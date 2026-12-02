import {
  Injectable,
  Logger,
  ServiceUnavailableException,
} from '@nestjs/common';
import { PasswordHasher } from '@nestjs/authentication';
import { PrismaService } from '../../prisma/prisma.service.js';
import { AuthTokenService } from '../email/auth-token.service.js';
import { MailService } from '../../mail/mail.service.js';
import {
  deletionConfirmEmail,
  deletionDoneEmail,
  exportReadyEmail,
} from '../../mail/email-templates.js';
import { toCsv, toPdf, type ExportFormat } from './gdpr-export.util.js';
import { RedisService } from '../../redis/redis.service.js';
import {
  SeedClient,
  type WorkspaceSnapshot,
} from '../../seeding/seed-client.service.js';
import {
  profileCacheKey,
  sessionCacheKeyFromHash,
} from '../../redis/cache-keys.js';

@Injectable()
export class GdprService {
  private readonly logger = new Logger(GdprService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly mail: MailService,
    private readonly tokens: AuthTokenService,
    private readonly passwordHasher: PasswordHasher,
    private readonly redis: RedisService,
    private readonly seedClient: SeedClient,
  ) {}

  private link(path: string, rawToken: string): string {
    const base = (process.env.FRONTEND_URL ?? '').replace(/\/+$/, '');
    return `${base}${path}#token=${encodeURIComponent(rawToken)}`;
  }

  async exportData(userId: number): Promise<Record<string, unknown>> {
    const user = await this.prisma.user.findUnique({
      where: { userId },
      include: { accounts: true, sessions: true, twoFactor: true },
    });
    if (!user) return { exportedAt: new Date().toISOString(), account: null };

    const workspace = await this.collectWorkspace(user.userTagId);

    return {
      meta: {
        generatedAt: new Date().toISOString(),
        service: 'auth-service',
        note: 'Identity data owned by the authentication service, plus the cross-service workspace read from the UserSeeder: profile, schedules, study folders and notes (full content), roadmaps, chat peers, your most recent 2000 messages and settings.',
        formats: ['json', 'csv', 'pdf'],
        workspaceIncluded: workspace.included,
        workspaceSource: workspace.source,
        ...(workspace.included ? {} : { workspaceError: workspace.error }),
      },
      account: {
        userTagId: user.userTagId,
        username: user.username,
        email: user.email,
        role: user.role,
        avatarUrl: user.avatarUrl,
        emailVerified: Boolean(user.emailVerifiedAt),
        emailVerifiedAt: user.emailVerifiedAt?.toISOString() ?? null,
        createdAt: user.createdAt.toISOString(),
        updatedAt: user.updatedAt.toISOString(),
      },
      linkedProviders: user.accounts.map((account) => ({
        provider: account.provider,
        linkedAt: account.createdAt.toISOString(),
      })),
      twoFactor: {
        enabled: Boolean(user.twoFactor?.isEnabled),
        enrolledAt: user.twoFactor?.createdAt?.toISOString() ?? null,
        backupCodesRemaining: user.twoFactor?.backupCodes.length ?? 0,
      },
      sessions: user.sessions.map((session) => ({
        createdAt: session.createdAt.toISOString(),
        expiresAt: session.expiresAt.toISOString(),
        ipAddress: session.ipAddress,
        userAgent: session.userAgent,
      })),

      ...(workspace.included
        ? {
            workspace: {
              schedules: workspace.data.schedules ?? [],
              studyNotes: workspace.data.notes ?? [],
              roadmaps: workspace.data.roadmaps ?? [],
              messages: workspace.data.messages ?? [],
              settings: workspace.data.settings ?? {},
              chatPeers: workspace.data.peers ?? [],
              metrics: workspace.data.metrics ?? {},
            },
          }
        : {}),
    };
  }

  private async collectWorkspace(
    userTagId: string,
  ): Promise<
    | { included: true; source: string; data: WorkspaceSnapshot }
    | { included: false; source: string; error: string }
  > {
    if (!this.seedClient.configured) {
      return {
        included: false,
        source: 'user-seeder /export',
        error: 'SEEDER_URL is not configured',
      };
    }
    const result = await this.seedClient.fetchFullExport(userTagId);
    if (!result.ok) {
      this.logger.warn(
        `workspace snapshot unavailable for ${userTagId}: ${result.error}`,
      );
      return {
        included: false,
        source: 'user-seeder /export',
        error: result.error,
      };
    }
    return { included: true, source: 'user-seeder /export', data: result.data };
  }

  async serializeExport(
    data: Record<string, unknown>,
    format: ExportFormat,
  ): Promise<{ body: Buffer; contentType: string; extension: string }> {
    if (format === 'csv') {
      return {
        body: Buffer.from(toCsv(data), 'utf-8'),
        contentType: 'text/csv; charset=utf-8',
        extension: 'csv',
      };
    }
    if (format === 'pdf') {
      return {
        body: await toPdf(data),
        contentType: 'application/pdf',
        extension: 'pdf',
      };
    }
    return {
      body: Buffer.from(JSON.stringify(data, null, 2), 'utf-8'),
      contentType: 'application/json; charset=utf-8',
      extension: 'json',
    };
  }

  async notifyExportReady(
    userId: number,
    format: ExportFormat = 'json',
  ): Promise<{ ok: boolean; email?: string }> {
    const user = await this.prisma.user.findUnique({ where: { userId } });
    if (!user) return { ok: false };

    await this.mail.send({
      to: user.email,
      ...exportReadyEmail(user.username, format),
    });
    return { ok: true, email: user.email };
  }

  async requestDeletion(
    userId: number,
    password?: string,
  ): Promise<
    | { ok: true }
    | {
        ok: false;
        reason:
          | 'not_found'
          | 'last_admin'
          | 'password_required'
          | 'invalid_password';
      }
  > {
    const user = await this.prisma.user.findUnique({ where: { userId } });
    if (!user) return { ok: false, reason: 'not_found' };

    if (user.passwordHash) {
      if (!password) return { ok: false, reason: 'password_required' };
      const valid = await this.passwordHasher.verify(
        password,
        user.passwordHash,
      );
      if (!valid) return { ok: false, reason: 'invalid_password' };
    }

    if (user.role === 'ADMIN') {
      const admins = await this.prisma.user.count({ where: { role: 'ADMIN' } });
      if (admins <= 1) return { ok: false, reason: 'last_admin' };
    }

    const { raw } = await this.tokens.issue(userId, 'ACCOUNT_DELETION');
    await this.mail.send({
      to: user.email,
      ...deletionConfirmEmail(this.link('/delete-account', raw), user.username),
    });
    return { ok: true };
  }

  async confirmDeletion(
    rawToken: string,
  ): Promise<{ ok: true } | { ok: false; reason: string }> {
    const token = await this.tokens.consume(rawToken, 'ACCOUNT_DELETION');
    if (!token) return { ok: false, reason: 'invalid_or_expired' };

    const user = await this.prisma.user.findUnique({
      where: { userId: token.userId },
    });
    if (!user) return { ok: false, reason: 'invalid_or_expired' };

    if (user.role === 'ADMIN') {
      const admins = await this.prisma.user.count({ where: { role: 'ADMIN' } });
      if (admins <= 1) return { ok: false, reason: 'last_admin' };
    }

    const { email, username } = user;

    const workspace = await this.seedClient.deleteWorkspace(user.userTagId);
    if (!workspace.ok) {
      this.logger.error(
        `GDPR cleanup failed for ${user.userTagId}: ${workspace.error}`,
      );
      throw new ServiceUnavailableException(
        'Your data could not be deleted everywhere yet. Nothing was removed; try again shortly.',
      );
    }

    const sessions = await this.prisma.session.findMany({
      where: { userId: user.userId },
      select: { tokenHash: true },
    });

    await this.prisma.$transaction(async (tx) => {
      await tx.session.deleteMany({ where: { userId: user.userId } });
      await tx.user.delete({ where: { userId: user.userId } });
    });

    await Promise.all([
      this.redis.del(profileCacheKey(user.userId)),
      ...sessions.map((s) =>
        this.redis.del(sessionCacheKeyFromHash(s.tokenHash)),
      ),
    ]);

    await this.mail.send({ to: email, ...deletionDoneEmail(username) });

    this.logger.log(`account deleted for userTagId ${user.userTagId}`);
    return { ok: true };
  }
}
