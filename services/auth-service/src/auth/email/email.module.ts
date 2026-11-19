import { Module } from '@nestjs/common';
import { PrismaModule } from '../../prisma/prisma.module.js';
import { SeedingModule } from '../../seeding/seeding.module.js';
import { EmailController } from './email.controller.js';
import { EmailVerificationService } from './email-verification.service.js';
import { AuthTokenService } from './auth-token.service.js';
import { AuthCleanupService } from './auth-cleanup.service.js';
import { AccountBlacklistModule } from '../account-blacklist.module.js';

//  Email verification + the shared emailed-token machinery. Exported so the auth
//  module (signup/signin) and the future GDPR module can reuse it. MailModule is
//  global, so MailService needs no import here. SeedingModule is imported because
//  a confirmed email change has to fan the new address out to the other schemas.

@Module({
  imports: [PrismaModule, SeedingModule, AccountBlacklistModule],
  controllers: [EmailController],
  providers: [EmailVerificationService, AuthTokenService, AuthCleanupService],
  exports: [EmailVerificationService, AuthTokenService],
})
export class EmailModule {}
