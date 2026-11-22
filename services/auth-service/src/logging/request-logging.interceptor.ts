import {
  CallHandler,
  ExecutionContext,
  Inject,
  Injectable,
  NestInterceptor,
} from '@nestjs/common';
import type { Request, Response } from 'express';
import type { Observable } from 'rxjs';
import { catchError, tap } from 'rxjs/operators';
import { throwError } from 'rxjs';
import { AppLogger } from './app-logger.js';
import { LOGGING_OPTIONS } from './logging.options.js';
import type { LoggingOptions } from './logging.options.js';
import { redactQuery } from './log-redactor.js';
import { isDependencyUnavailable } from '../common/prisma-errors.js';
import {
  currentRequestContext,
  patchRequestContext,
} from './request-context.js';

const MAX_USER_AGENT = 160;

interface AuthenticatedRequest extends Request {
  user?: { sub?: number; userTag?: string };
}

/**
 * One line per request, in and out, shaped like the chat_system interceptor.
 *
 * Differences from that one, all deliberate:
 * - the body is NOT logged unless `LOG_HTTP_BODY=true`, and it is redacted when
 *   it is: this service's bodies carry passwords and 2FA codes
 * - headers are never logged wholesale (they carry the session cookie)
 * - a single line per request rather than eight, so `make dev-logs` stays usable
 * - the health path is skipped, since Docker probes it every 5s
 * - failures log at `warn` for a 4xx and `error` for a 5xx
 */
@Injectable()
export class RequestLoggingInterceptor implements NestInterceptor {
  constructor(
    private readonly logger: AppLogger,
    @Inject(LOGGING_OPTIONS) private readonly options: LoggingOptions,
  ) {}

  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    if (context.getType() !== 'http') return next.handle();

    const http = context.switchToHttp();
    const request = http.getRequest<AuthenticatedRequest>();
    const response = http.getResponse<Response>();

    const method = request.method;
    const rawUrl = request.originalUrl ?? request.url;
    const path = rawUrl.split('?')[0] ?? rawUrl;

    if (this.options.skipPaths.some((skip) => path === skip)) {
      return next.handle();
    }

    const requestId = currentRequestContext()?.requestId ?? '-';
    const startedAt = Date.now();
    const ip = request.ip ?? 'unknown';
    const userAgent = truncate(
      String(request.headers['user-agent'] ?? 'unknown'),
      MAX_USER_AGENT,
    );

    // The query string is part of the URL, so logging the raw URL would leak
    // whatever a sensitive key held regardless of the redaction below. Rebuild
    // the target from the path plus a redacted query instead.
    const query = this.options.logQuery
      ? redactQuery(request.query as Record<string, unknown>)
      : undefined;
    const target = query ? `${path}?${toSearchParams(query)}` : path;

    const inbound: Record<string, unknown> = { ip, ua: userAgent };
    if (this.options.logBody) {
      const body = request.body as Record<string, unknown> | undefined;
      if (body && Object.keys(body).length > 0) inbound['body'] = body;
    }

    this.logger.log(`${method} ${target}`, {
      reqId: requestId,
      ...inbound,
    });

    return next.handle().pipe(
      tap(() => {
        // The guard runs before the handler and is what discovers the user, so
        // read it on the way out.
        const user = request.user;
        if (user?.sub !== undefined) {
          patchRequestContext({ userId: user.sub, userTag: user.userTag });
        }
        this.logger.log(`${method} ${target}`, {
          reqId: requestId,
          status: response.statusCode,
          ms: Date.now() - startedAt,
          ...(user?.sub !== undefined ? { userId: user.sub } : {}),
        });
      }),
      catchError((error: unknown) => {
        // A dependency outage reaches this interceptor as the raw driver error,
        // because the exception filter that turns it into a 503 runs after this
        // point. Classify it the same way the filter does, or every outage
        // request logs a fabricated 500 plus a stack and buries real failures.
        // Note 503 >= 500, so this needs its own branch: the level below is not
        // enough to keep the stack out.
        const dependencyDown = isDependencyUnavailable(error);
        const status = dependencyDown ? 503 : (extractStatus(error) ?? 500);
        const message = error instanceof Error ? error.message : String(error);
        const fields = {
          reqId: requestId,
          status,
          ms: Date.now() - startedAt,
          error: message,
        };
        if (dependencyDown) {
          this.logger.warn(`${method} ${target}`, fields);
        } else if (status >= 500) {
          this.logger.error(`${method} ${target}`, {
            ...fields,
            ...(error instanceof Error && error.stack
              ? { stack: error.stack }
              : {}),
          });
        } else {
          this.logger.warn(`${method} ${target}`, fields);
        }
        return throwError(() => error);
      }),
    );
  }
}

function extractStatus(error: unknown): number | undefined {
  if (typeof error === 'object' && error !== null && 'status' in error) {
    const status = (error as { status?: unknown }).status;
    if (typeof status === 'number') return status;
  }
  if (typeof error === 'object' && error !== null && 'getStatus' in error) {
    const getStatus = (error as { getStatus?: unknown }).getStatus;
    if (typeof getStatus === 'function') {
      const value: unknown = getStatus.call(error);
      if (typeof value === 'number') return value;
    }
  }
  return undefined;
}

function truncate(value: string, max: number): string {
  return value.length > max ? `${value.slice(0, max)}…` : value;
}

/** Serialises the already-redacted query back into a readable query string. */
function toSearchParams(query: Record<string, unknown>): string {
  // Not URLSearchParams: it escapes the brackets in '[redacted]' to
  // '%5Bredacted%5D', which is unreadable in a log line.
  return Object.entries(query)
    .map(([key, value]) => {
      const rendered =
        typeof value === 'string' ? value : JSON.stringify(value);
      return `${encodeURIComponent(key)}=${rendered}`;
    })
    .join('&');
}
