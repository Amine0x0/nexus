import {
  Injectable,
  Logger,
  OnModuleDestroy,
  OnModuleInit,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { SeedClient } from './seed-client.service.js';

const TICK_MS = 2_000;
const BATCH = 20;
const MAX_ATTEMPTS = 8;


@Injectable()
export class SeedWorker implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(SeedWorker.name);
  private timer?: NodeJS.Timeout;
  private running = false;

  constructor(
    private readonly prisma: PrismaService,
    private readonly client: SeedClient,
  ) {}

  onModuleInit() {
    if (!this.client.configured) {
      // Not fatal: accounts still get created, their outbox rows just wait.
      this.logger.warn('SEEDER_URL not set: seed worker disabled');
      return;
    }
    this.timer = setInterval(() => void this.tick(), TICK_MS);
    this.timer.unref?.();
    this.logger.log(`seed worker started (tick ${TICK_MS}ms)`);
  }

  onModuleDestroy() {
    if (this.timer) clearInterval(this.timer);
  }

  private async tick() {
    if (this.running) return; // a slow drain must not stack up
    this.running = true;
    try {
      await this.drain();
    } catch (err) {
      this.logger.error(`drain failed: ${(err as Error).message}`);
    } finally {
      this.running = false;
    }
  }

  private async drain() {
    const pending = await this.prisma.seedOutbox.findMany({
      where: { status: 'pending', nextRetryAt: { lte: new Date() } },
      orderBy: { createdAt: 'asc' },
      take: BATCH,
    });

    for (const row of pending) {
      const user = await this.prisma.user.findUnique({
        where: { userId: row.userId },
      });
      if (!user) {
        await this.prisma.seedOutbox.update({
          where: { id: row.id },
          data: { status: 'failed', lastError: 'user no longer exists' },
        });
        continue;
      }

      const result = await this.client.send({
        userTagId: user.userTagId,
        username: user.username,
        email: user.email,
        avatarUrl: user.avatarUrl,
      });

      if (result.ok) {
        await this.prisma.seedOutbox.update({
          where: { id: row.id },
          data: {
            status: 'sent',
            sentAt: new Date(),
            attempts: row.attempts + 1,
            lastError: null,
          },
        });
        this.logger.log(
          `seeded ${user.userTagId} (${row.event}; ${result.created} created, ${result.updated} updated)`,
        );
        continue;
      }

      // A 4xx (e.g. 409) is terminal; so is exhausting the attempt budget.
      const attempts = row.attempts + 1;
      const terminal = !result.retryable || attempts >= MAX_ATTEMPTS;
      await this.prisma.seedOutbox.update({
        where: { id: row.id },
        data: {
          attempts,
          lastError: result.error,
          status: terminal ? 'failed' : 'pending',
          nextRetryAt: new Date(Date.now() + backoffMs(attempts)),
        },
      });
      if (terminal) {
        this.logger.error(
          `seed permanently failed for ${user.userTagId}: ${result.error}`,
        );
      } else {
        // Visible on every attempt: a misconfigured seeder (wrong DSN, auth
        // schema without grants, projection tables missing) has to be
        // diagnosable from `docker compose logs auth-service` alone.
        this.logger.warn(
          `seed attempt ${attempts}/${MAX_ATTEMPTS} failed for ${user.userTagId} (retrying): ${result.error}`,
        );
      }
    }
  }
}

// 1s, 2s, 4s, ... capped at 60s.
function backoffMs(attempts: number): number {
  return Math.min(1_000 * 2 ** (attempts - 1), 60_000);
}
