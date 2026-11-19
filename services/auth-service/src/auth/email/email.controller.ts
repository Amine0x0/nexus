import {
  BadRequestException,
  Body,
  Controller,
  HttpCode,
  HttpStatus,
  Post,
} from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import { EmailVerificationService } from './email-verification.service.js';
import { VerifyEmailDto } from './dto/verify-email.dto.js';
import { ResendEmailDto } from './dto/resend-email.dto.js';

// Same generic answer for every resend request, whatever the outcome. This is
// what keeps the endpoint from leaking which addresses are registered.
const RESEND_MESSAGE =
  'If that address needs verification, a new link has been sent.';

@Controller('auth/email')
export class EmailController {
  constructor(private readonly email: EmailVerificationService) {}


  //  Confirm an address from the emailed link. Public: the token is the proof.
  //  Throttled by IP (and by nginx at the edge) so the endpoint cannot be used
  //  to brute-force token values.

  // 20/min: nginx auth_zone is 20r/m (burst 10), so the two agree.
  @Throttle({ default: { limit: 20, ttl: 60_000 } })
  @Post('verify')
  @HttpCode(HttpStatus.OK)
  async verify(@Body() dto: VerifyEmailDto) {
    const result = await this.email.verify(dto.token);
    if (!result.ok) {
      throw new BadRequestException(
        'This verification link is invalid or has expired. Request a new one.',
      );
    }
    return { message: 'Email verified. You can sign in now.' };
  }

  //  Resend the verification email. Public, but never reveals account existence.
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  @Post('resend')
  @HttpCode(HttpStatus.ACCEPTED)
  async resend(@Body() dto: ResendEmailDto) {
    await this.email.resend(dto.email);
    return { message: RESEND_MESSAGE };
  }

  //  Confirm a pending email change from the emailed link. Public (token-bound).
  @Throttle({ default: { limit: 20, ttl: 60_000 } })
  @Post('change/confirm')
  @HttpCode(HttpStatus.OK)
  async changeConfirm(@Body() dto: VerifyEmailDto) {
    const result = await this.email.confirmEmailChange(dto.token);
    if (!result.ok) {
      const messages: Record<string, string> = {
        invalid_or_expired:
          'This confirmation link is invalid or has expired. Request a new one.',
        email_taken: 'That email address is already in use.',
      };
      throw new BadRequestException(
        messages[result.reason] ?? 'Confirmation failed.',
      );
    }
    return { message: 'Email address updated.', email: result.email };
  }
}
