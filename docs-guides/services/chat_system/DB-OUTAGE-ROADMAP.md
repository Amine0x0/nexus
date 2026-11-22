# chat_system — Postgres outage roadmap

Owner-facing checklist. Scope: what `chat_system` does today when Postgres (or
pgbouncer) is unreachable, what is wrong with it, and the smallest change that
fixes it. Background: `docs-guides/DB-OUTAGE-VERIFICATION.md`.

You own `services/chat_system/`. Nothing here requires touching another
service.

---

## TL;DR

You are **ahead** of study-service, schedule-service and dashboard-settings:
you already register a global `PrismaExceptionFilter`. But it does not fire for
an outage, and it never will, because it catches the wrong class.

| # | Defect | Effect | Effort |
| --- | --- | --- | --- |
| 1 | `@Catch(Prisma.PrismaClientKnownRequestError)` only | A dead database raises `PrismaClientInitializationError` (`P1001`), a **different class**. It is not caught, so it escapes as `500`. | small |
| 2 | No timeouts on the pool | Blackholed database hangs the request for ~60 s, then nginx `504`. | small |
| 3 | `$connect()` throws during boot | Postgres down at start = **crash loop** under `restart: unless-stopped`. | small |
| 4 | No `Retry-After`, no stable code | Even when your filter does answer `503`, the body has no machine-readable discriminator and no retry hint. | small |

---

## Defect 1 — the filter catches the wrong exception class

### Where

`services/chat_system/src/apps/chatsystem/src/prisma-exception.filter.ts:5`

```ts
@Catch(Prisma.PrismaClientKnownRequestError)
export class PrismaExceptionFilter implements ExceptionFilter {
```

and the fallback at line 14:

```ts
const [status, message] = map[exception.code] ?? [HttpStatus.SERVICE_UNAVAILABLE, 'Database temporarily unavailable'];
```

### What goes wrong

Prisma has three error classes and they are **not** related by inheritance in
the way the `@Catch` decorator needs:

| Class | When | Example |
| --- | --- | --- |
| `PrismaClientKnownRequestError` | the server answered and rejected the query | `P2002` unique violation |
| `PrismaClientInitializationError` | the client could not reach the server | `P1001` cannot reach database server |
| `PrismaClientUnknownRequestError` | the server answered with an unrecognised error | — |

A dead Postgres raises **`PrismaClientInitializationError`** with code `P1001`.
`@Catch(Prisma.PrismaClientKnownRequestError)` does not match it, so Nest's
default handler answers:

```json
{ "statusCode": 500, "message": "Internal server error" }
```

Note the irony: the `?? [HttpStatus.SERVICE_UNAVAILABLE, ...]` fallback on line
14 is correct and unreachable for an outage. The filter was written to handle
this case; it just never gets the chance.

### Fix

Catch broadly and classify, rather than enumerating classes in the decorator.
`@Catch()` with no argument matches every exception, so the filter must then
delegate anything it does not own:

```ts
import {
  ArgumentsHost, Catch, HttpException, HttpStatus,
} from '@nestjs/common';
import { BaseExceptionFilter } from '@nestjs/core';
import { Prisma } from '../../../generated/prisma/client';

@Catch()
export class PrismaExceptionFilter extends BaseExceptionFilter {
  catch(exception: unknown, host: ArgumentsHost) {
    if (exception instanceof HttpException) {
      super.catch(exception, host);
      return;
    }

    if (isDatabaseUnavailable(exception)) {
      host.switchToHttp().getResponse().setHeader('Retry-After', '5');
      super.catch(
        new ServiceUnavailableException({
          code: 'DB_UNAVAILABLE',
          retryAfter: 5,
          message: 'The service is temporarily unavailable. Please try again.',
        }),
        host,
      );
      return;
    }

    // keep your existing P2002/P2003/P2025 mapping here
    ...
  }
}
```

`isDatabaseUnavailable` can be copied from
`services/auth-service/src/common/prisma-errors.ts` (rename it, or import the
logic). It matches `P1001`/`P1002`/`P1017`/`P2024`, SQLSTATE
`08P01`/`08006`/`57P0x`, `ECONNREFUSED`, `Connection terminated`, and
`getaddrinfo` — that last one matters because Docker's DNS drops a stopped
container's name, so `docker compose stop pgbouncer` arrives as
`getaddrinfo EAI_AGAIN pgbouncer` and carries **no** Prisma code at all.

Two registration notes:

- You currently call `app.useGlobalFilters()` **twice**
  (`main.ts:13` and `main.ts:14`). The second call **replaces** the first, it
  does not add to it. With a single `@Catch()` filter that owns both Prisma and
  Multer cases this stops mattering; if you keep two filters, register them in
  one call: `app.useGlobalFilters(new PrismaExceptionFilter(), new MulterExceptionFilter())`.
- Because your filter now catches everything, it must extend
  `BaseExceptionFilter` and forward `HttpException` unchanged, or your existing
  `404`s and validation errors will be rewritten.

### Verify

```bash
docker compose stop postgres
curl -ski https://localhost:8443/api/chat/channels -H "Cookie: session=$TOKEN"
# at the edge: 200 + {"ok":false,...} envelope
# directly:   503 + Retry-After: 5
docker compose exec nginx wget -qO- --server-response \
  http://chat-system:3000/api/chat/channels 2>&1 | head -3
```

---

## Defect 2 — no timeouts on the database path

### Where

`services/chat_system/src/apps/chatsystem/src/prisma.service.ts:12-16`

```ts
super({
  adapter: new PrismaPg({
    connectionString: process.env.DATABASE_URL ?? process.env.CHAT_DATABASE_URL,
  }),
});
```

### What goes wrong

No `connectionTimeoutMillis`, no `query_timeout`, no pool bound. A *refused*
connection fails fast; a **blackholed** one (container up, packets dropped,
pgbouncer saturated, host swapping) waits until nginx's `proxy_read_timeout 60s`
fires and answers `504`. Measured at 60.03 s on the auth service before it was
bounded. Five such requests occupy the pool and the service is dead for
everyone.

### Fix

```ts
super({
  adapter: new PrismaPg({
    connectionString: process.env.DATABASE_URL ?? process.env.CHAT_DATABASE_URL,
    max: 5,
    connectionTimeoutMillis: 3_000,
    query_timeout: 5_000,
  }),
});
```

`query_timeout` must be the **client-side** option: pgbouncer runs
`pool_mode = transaction` and ignores `options`
(`services/pgbouncer/pgbouncer.ini.tmpl:25`), so server-side
`statement_timeout` never gets through.

Reference: `services/auth-service/src/prisma/prisma.service.ts`.

---

## Defect 3 — a dead database at boot crashes the container

### Where

`services/chat_system/src/apps/chatsystem/src/prisma.service.ts:18-20`

```ts
onModuleInit() {
  return this.$connect();
}
```

### What goes wrong

The returned promise rejects, Nest aborts startup, the process exits, and
`restart: unless-stopped` starts it again — a crash loop for the length of the
outage. The pool reconnects on its own once Postgres returns, so this buys
nothing.

### Fix

```ts
async onModuleInit() {
  try {
    await this.$connect();
  } catch (error) {
    // A database that is merely DOWN must not abort startup: with
    // restart: unless-stopped that turns a Postgres blip into a crash loop.
    console.warn(
      `Database not reachable at startup, retrying in the background: ${
        error instanceof Error ? error.message : String(error)
      }`,
    );
  }
}
```

---

## Defect 4 — the 503 carries no discriminator

Your filter already answers `SERVICE_UNAVAILABLE` for unknown codes, but the
body is `{ "statusCode": 503, "message": "Database temporarily unavailable" }`.
The frontend cannot distinguish that from study-service's "AI key missing"
`503`, so it treats both as "wait" or both as "broken" depending on where it
looks.

Add a stable `code` and a `Retry-After` header, matching the rest of the stack:

```json
{ "code": "DB_UNAVAILABLE", "retryAfter": 5,
  "message": "The service is temporarily unavailable. Please try again." }
```

`DB_UNAVAILABLE` is reserved for **database** unavailability. Do not use it for
anything else, or the SPA shows its database waiting screen for an unrelated
failure.

---

## Checklist

- [ ] Filter catches `PrismaClientInitializationError`, not only
      `PrismaClientKnownRequestError`.
- [ ] Filter extends `BaseExceptionFilter` and forwards `HttpException`
      untouched (so `404`s and validation errors are not rewritten).
- [ ] Both filters registered in **one** `useGlobalFilters(...)` call.
- [ ] `connectionTimeoutMillis` + `query_timeout` + `max` on the adapter.
- [ ] `onModuleInit` catches the connect error instead of throwing.
- [ ] Outage answers `503` + `code: DB_UNAVAILABLE` + `Retry-After: 5`.
- [ ] Container stays up when Postgres is down at boot.
- [ ] A request during an outage fails in seconds, not 60.

---

## Related

- `docs-guides/DB-OUTAGE-VERIFICATION.md` — measurements and the auth-service
  reference implementation.
- `docs-guides/EDGE-OUTAGE-ENVELOPE.md` — what the gateway does with your status.
- `docs-guides/services/chat_system/src/README.md` — your service's own docs.
