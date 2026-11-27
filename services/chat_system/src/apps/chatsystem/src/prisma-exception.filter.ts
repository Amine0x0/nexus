import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import { Prisma } from '../../../generated/prisma/client';

type PrismaError =
  | Prisma.PrismaClientKnownRequestError
  | Prisma.PrismaClientUnknownRequestError
  | Prisma.PrismaClientInitializationError
  | Prisma.PrismaClientValidationError
  | Prisma.PrismaClientRustPanicError;

const KNOWN_ERROR_MAP: Record<string, [number, string]> = {
  P2002: [HttpStatus.CONFLICT, 'Already exists'],
  P2003: [HttpStatus.CONFLICT, 'Operation conflicts with related data'],
  P2025: [HttpStatus.NOT_FOUND, 'Record not found'],
  P2034: [HttpStatus.CONFLICT, 'Concurrent update conflict, please retry'],
};

@Catch(
  Prisma.PrismaClientKnownRequestError,
  Prisma.PrismaClientUnknownRequestError,
  Prisma.PrismaClientInitializationError,
  Prisma.PrismaClientValidationError,
  Prisma.PrismaClientRustPanicError,
)
export class PrismaExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(PrismaExceptionFilter.name);

  catch(exception: PrismaError, host: ArgumentsHost): void {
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
    } else {
      this.logger.warn(`Prisma error (${exception.name}): ${exception.message}`);
    }

    res.setHeader?.('Retry-After', '5');
    res.status(HttpStatus.SERVICE_UNAVAILABLE).json({
      statusCode: HttpStatus.SERVICE_UNAVAILABLE,
      code: 'DB_UNAVAILABLE',
      retryAfter: 5,
      message: 'Database temporarily unavailable',
    });
  }
}
