import {
  ArgumentsHost,
  Catch,
  HttpException,
  HttpServer,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import { BaseExceptionFilter } from '@nestjs/core';
import { Prisma } from '../../../generated/prisma/client';

const KNOWN_ERROR_MAP: Record<string, [number, string]> = {
  P2002: [HttpStatus.CONFLICT, 'Already exists'],
  P2003: [HttpStatus.CONFLICT, 'Operation conflicts with related data'],
  P2020: [HttpStatus.BAD_REQUEST, 'Value out of range'],
  P2025: [HttpStatus.NOT_FOUND, 'Record not found'],
  P2034: [HttpStatus.CONFLICT, 'Concurrent update conflict, please retry'],
};

const PG_CONFLICT_CODES = new Set(['23505', '23503', '40001', '40P01']);
const PG_BAD_REQUEST_CODES = new Set(['22P02', '22003']);
const TRANSIENT_CODES = new Set(['ECONNREFUSED', 'ECONNRESET', 'ETIMEDOUT', 'EPIPE', 'ENOTFOUND']);
const DB_UNAVAILABLE_RE =
  /server_login_retry|server login has been failing|connection terminated|timeout exceeded when trying to connect|too many clients|sorry, too many clients|the database system is starting up|database.*unavailable|p2024/i;

function pgErrorCode(err: unknown): string | undefined {
  if (!err || typeof err !== 'object') return undefined;
  const e = err as { code?: unknown; cause?: unknown };
  if (typeof e.code === 'string') return e.code;
  if (e.cause && typeof e.cause === 'object' && typeof (e.cause as { code?: unknown }).code === 'string') {
    return (e.cause as { code: string }).code;
  }
  return undefined;
}

@Catch()
export class PrismaExceptionFilter extends BaseExceptionFilter {
  private readonly logger = new Logger(PrismaExceptionFilter.name);

  constructor(applicationRef?: HttpServer) {
    super(applicationRef);
  }

  catch(exception: unknown, host: ArgumentsHost): void {
    if (exception instanceof HttpException) {
      super.catch(exception, host);
      return;
    }

    const res = host.switchToHttp().getResponse();

    if (exception instanceof Prisma.PrismaClientValidationError) {
      res
        .status(HttpStatus.BAD_REQUEST)
        .json({ statusCode: HttpStatus.BAD_REQUEST, message: 'Invalid query parameters' });
      return;
    }

    if (exception instanceof Prisma.PrismaClientKnownRequestError) {
      const mapped = KNOWN_ERROR_MAP[exception.code];
      if (mapped) {
        const [status, message] = mapped;
        res.status(status).json({ statusCode: status, message });
        return;
      }
      this.logger.warn(`Prisma ${exception.code}: ${exception.message}`);
      this.sendDbUnavailable(res);
      return;
    }

    if (
      exception instanceof Prisma.PrismaClientUnknownRequestError ||
      exception instanceof Prisma.PrismaClientInitializationError ||
      exception instanceof Prisma.PrismaClientRustPanicError
    ) {
      this.logger.warn(`Prisma error (${exception.name}): ${exception.message}`);
      this.sendDbUnavailable(res);
      return;
    }

    const code = pgErrorCode(exception);
    const msg = exception instanceof Error ? exception.message : '';
    if (code && PG_BAD_REQUEST_CODES.has(code)) {
      res.status(HttpStatus.BAD_REQUEST).json({ statusCode: HttpStatus.BAD_REQUEST, message: 'Invalid database value' });
      return;
    }
    if (code && PG_CONFLICT_CODES.has(code)) {
      res.status(HttpStatus.CONFLICT).json({ statusCode: HttpStatus.CONFLICT, message: 'Concurrent update conflict, please retry' });
      return;
    }
    if (
      (code && (TRANSIENT_CODES.has(code) || code.startsWith('08') || code.startsWith('53') || code.startsWith('57'))) ||
      DB_UNAVAILABLE_RE.test(msg)
    ) {
      this.logger.warn(`DB driver error (${code ?? 'unknown'}): ${msg}`);
      this.sendDbUnavailable(res);
      return;
    }

    super.catch(exception, host);
  }

  private sendDbUnavailable(res: { setHeader?: (k: string, v: string) => void; status: (s: number) => { json: (b: unknown) => void } }): void {
    res.setHeader?.('Retry-After', '5');
    res.status(HttpStatus.SERVICE_UNAVAILABLE).json({
      statusCode: HttpStatus.SERVICE_UNAVAILABLE,
      code: 'DB_UNAVAILABLE',
      retryAfter: 5,
      message: 'Database temporarily unavailable',
    });
  }
}
