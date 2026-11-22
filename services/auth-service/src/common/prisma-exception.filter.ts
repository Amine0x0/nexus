import {
  ArgumentsHost,
  BadRequestException,
  Catch,
  ConflictException,
  HttpException,
  Logger,
  NotFoundException,
  ServiceUnavailableException,
} from '@nestjs/common';
import { BaseExceptionFilter } from '@nestjs/core';
import { isDependencyUnavailable, prismaErrorCode } from './prisma-errors.js';

/**
 * Marker the SPA uses to tell "the database is down" apart from every other
 * 503. A bare status is ambiguous — study-service answers 503 for an
 * unconfigured AI key — so the body carries a code the client can match on.
 */
export const DB_UNAVAILABLE = 'DB_UNAVAILABLE';

/**
 * Seconds a client should wait before asking again while the database is
 * unreachable. Sent as `Retry-After` and repeated in the body so the gateway's
 * 200 envelope (services/gateway/snippets/upstream-outage.conf) can carry the
 * same number to the browser, which uses it as a floor for its own backoff.
 */
export const DB_RETRY_AFTER_SECONDS = 5;

/**
 * Last-resort mapping for Prisma errors that no service-level handler caught.
 *
 * Signup and OAuth catch P2002 themselves because they can retry or return a
 * specific message; this filter makes sure a race in any other auth path is a
 * deterministic 409 instead of an opaque 500.
 *
 * The dependency case matters most during an outage: a database that is down is
 * a 503 ("try again"), never a 500 ("this is broken"). The frontend keys off the
 * difference to keep a valid session instead of signing the user out.
 */
@Catch()
export class PrismaExceptionFilter extends BaseExceptionFilter {
  private readonly logger = new Logger(PrismaExceptionFilter.name);

  catch(exception: unknown, host: ArgumentsHost): void {
    if (exception instanceof HttpException) {
      super.catch(exception, host);
      return;
    }

    if (isDependencyUnavailable(exception)) {
      // Logged at warn, not error: an outage is expected and transient, and a
      // per-request error line for every call would bury the real failures.
      this.logger.warn('Database unavailable, answering 503');
      host
        .switchToHttp()
        .getResponse<{ setHeader?: (name: string, value: string) => void }>()
        .setHeader?.('Retry-After', String(DB_RETRY_AFTER_SECONDS));
      const body = new ServiceUnavailableException({
        // The `code` is the discriminator the SPA gates on. A bare 503 is not
        // enough: study-service also answers 503 for an unconfigured AI key or
        // a provider 429, and gating the whole app on that would lock a user out
        // of a working app.
        code: DB_UNAVAILABLE,
        retryAfter: DB_RETRY_AFTER_SECONDS,
        message: 'The service is temporarily unavailable. Please try again.',
      });
      super.catch(body, host);
      return;
    }

    switch (prismaErrorCode(exception)) {
      case 'P2002':
        this.logger.warn('Unhandled unique constraint violation mapped to 409');
        super.catch(
          new ConflictException('That value is already in use'),
          host,
        );
        return;
      case 'P2003':
        this.logger.warn('Unhandled foreign key violation mapped to 400');
        super.catch(
          new BadRequestException('Related record does not exist'),
          host,
        );
        return;
      case 'P2025':
        super.catch(new NotFoundException('Record not found'), host);
        return;
      default:
        super.catch(exception, host);
    }
  }
}
