import { Module } from '@nestjs/common';
import { PrismaModule } from '../prisma/prisma.module.js';
import { AccountBlacklistService } from './account-blacklist.service.js';

/**
 * Shared blacklist provider. Kept in its own module so AuthModule, GdprModule
 * and EmailModule can all depend on it without importing each other (which
 * would create a cycle: GDPR needs the auth token/mail machinery, auth needs
 * the deletion flow's list).
 */
@Module({
  imports: [PrismaModule],
  providers: [AccountBlacklistService],
  exports: [AccountBlacklistService],
})
export class AccountBlacklistModule {}
