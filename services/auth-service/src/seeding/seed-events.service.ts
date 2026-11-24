import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { SeedClient } from './seed-client.service.js';
import type { SeedEvent } from './seed-client.service.js';

type SeedOutboxWriter = {
  seedOutbox: {
    create(args: {
      data: { userId: number; userTagId: string; event: SeedEvent };
    }): Promise<unknown>;
  };
};

@Injectable()
export class SeedEventsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly client: SeedClient,
  ) {}

  async enqueue(
    tx: SeedOutboxWriter,
    userId: number,
    userTagId: string,
    event: SeedEvent,
  ): Promise<void> {
    await tx.seedOutbox.create({ data: { userId, userTagId, event } });
  }

  async enqueueIfChanged(
    tx: SeedOutboxWriter,
    before: { userId: number; userTagId: string } & Record<string, unknown>,
    after: { userId: number; userTagId: string } & Record<string, unknown>,
  ): Promise<void> {
    const fields = ['username', 'email', 'role', 'avatarUrl'] as const;
    const changed = fields.some((f) => before[f] !== after[f]);
    if (changed) {
      await this.enqueue(tx, after.userId, after.userTagId, 'updated');
    }
  }

  
  async pendingCount(): Promise<number | null> {
    try {
      return await this.prisma.seedOutbox.count({
        where: { status: 'pending' },
      });
    } catch {
      return null;
    }
  }

  /**
   * True once the seeder has acknowledged this user's `created` row, i.e. the
   * other services can resolve the userTagId against their own projection
   * tables. Sign-in is gated on it: those services only see their projection,
   * so letting an unprojected user in answers 404 on every page that needs the
   * user's workspace.
   *
   * No row at all means the account predates the outbox (or a path never
   * enqueued one); there is nothing to wait for, so it is not blocked.
   */
  async isProjected(userId: number): Promise<boolean> {
    // Without a seeder there is no projection to wait for; blocking sign-in
    // would lock every account out of a stack that runs auth on its own.
    if (!this.client.configured) return true;

    const row = await this.prisma.seedOutbox.findFirst({
      where: { userId, event: 'created' },
      orderBy: { createdAt: 'desc' },
      select: { status: true },
    });
    return !row || row.status === 'sent';
  }
}
