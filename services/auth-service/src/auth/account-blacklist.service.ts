import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import type { Prisma } from '../generated/prisma/client.js';

/**
 * Why a handle was blacklisted. Only self-service GDPR deletion exists today;
 * the column is here so an administrator-driven removal can be labelled later
 * without a migration.
 */
export type BlacklistReason = 'gdpr_self_service';

export type BlacklistEntry = {
  email: string;
  username: string;
  reason: BlacklistReason;
};

const normalizeEmail = (email: string) => email.trim().toLowerCase();
const normalizeUsername = (username: string) => username.trim();

/**
 * The account blacklist. When a user deletes their own account we keep only the
 * two identity handles — the email address and the username — and nothing else,
 * so the same person can never create an account again while the rest of their
 * personal data stays deleted (GDPR art. 17 keeps only what a legal/security
 * obligation needs).
 *
 * The email is the primary key of the list: it is unique per person, whereas a
 * username is a public handle. Both are checked, so nobody can re-register with
 * either the same address or the same (unique) username.
 */
@Injectable()
export class AccountBlacklistService {
  private readonly logger = new Logger(AccountBlacklistService.name);

  constructor(private readonly prisma: PrismaService) {}

  /**
   * True when the email or the (optional) username belongs to a deleted
   * account. Called before every account creation path: password signup and
   * first-time OAuth sign-in.
   */
  async isBlocked(email: string, username?: string): Promise<boolean> {
    const handles: Prisma.DeletedAccountWhereInput[] = [
      { email: normalizeEmail(email) },
    ];
    if (username?.trim()) {
      handles.push({ username: normalizeUsername(username) });
    }

    const hit = await this.prisma.deletedAccount.findFirst({
      where: { OR: handles },
      select: { id: true },
    });
    return Boolean(hit);
  }

  /**
   * Record a deleted account. Takes the transaction client so the blacklist row
   * commits in the same transaction as the user delete: either the account is
   * gone AND blocked, or neither happened.
   *
   * `upsert` because the same address can only be recorded once (unique), and a
   * retried deletion must not fail on the second attempt.
   */
  async block(
    tx: Prisma.TransactionClient,
    entry: BlacklistEntry,
  ): Promise<void> {
    const email = normalizeEmail(entry.email);
    const username = normalizeUsername(entry.username);

    await tx.deletedAccount.upsert({
      where: { email },
      create: { email, username, reason: entry.reason },
      update: { username, reason: entry.reason },
    });

    // Deliberately no email/username here: logs must not become a copy of the
    // personal data the deletion was meant to remove.
    this.logger.log(
      `a deleted account was added to the blacklist (${entry.reason})`,
    );
  }
}
