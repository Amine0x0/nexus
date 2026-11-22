# study-service — Postgres outage roadmap

Owner-facing checklist. Scope: what study-service does today when Postgres (or
pgbouncer) is unreachable, what is wrong with it, and the smallest change that
fixes it. Background: `docs-guides/DB-OUTAGE-VERIFICATION.md`.

You own `services/study-service/`. Nothing here requires touching another
service.

---

## TL;DR

Three defects, in priority order:

| # | Defect | Effect | Effort |
| --- | --- | --- | --- |
| 1 | No client-side timeouts on the pool | A blackholed database holds a request for **60 s**, then nginx answers `504`. Five such requests exhaust the pool. | small |
| 2 | `$connect()` throws during boot | Postgres down at start = **crash loop**. With `restart: unless-stopped` it restarts forever. | small |
| 3 | No dependency classifier, no global filter | A dead database answers **`500 Internal Server Error`** — indistinguishable from a bug, and the client is never told to retry. | medium |

Fix them in that order. #1 and #2 are a dozen lines each; #3 is the real work.

---

## Why this matters to you specifically

The gateway now rewrites your `5xx` into a `200 {"ok":false,...}` envelope
(`services/gateway/snippets/upstream-outage.conf`), so **the browser no longer
shows a console error**. That is the good news, and it is also the trap:

- Anyone calling study-service **directly** — another service, an e2e test,
  `curl` against the container, the admin status page — still sees the raw
  `500`.
- Your **log** still says `500` for an outage, so a real bug and a dead database
  look identical while you are debugging.
- The envelope carries `retryAfter: 5` regardless, so the SPA tells the user to
  retry a request your service answered as if it were broken.

The fix is to answer `503` yourself, which is the honest status, and leave the
gateway to translate it for the browser.

---

## Defect 1 — no timeouts on the database path

### Where

`services/study-service/src/prisma/prisma.service.ts:17`

```ts
super({ adapter: new PrismaPg({ connectionString }) });
```

### What goes wrong

`node-postgres` defaults to **no** connect timeout and **no** query timeout. If
Postgres is *stopped*, the TCP connect is refused immediately and you get a fast
error. If Postgres is **blackholed** — the container is up but the network drops
packets, pgbouncer is saturated, the host is swapping — the request waits until
something else gives up.

Measured in this repo on the auth service, before it was bounded: **60.03 s**,
ending in an nginx `504`. The number is nginx's `proxy_read_timeout`, not
anything study-service did. During those 60 seconds the request holds one of
your pool connections; five of them and the service is dead for everyone.

### Fix

```ts
const CONNECT_TIMEOUT_MS = 3_000;
const QUERY_TIMEOUT_MS = 5_000;
const POOL_SIZE = 5;

super({
  adapter: new PrismaPg(
    {
      connectionString,
      max: POOL_SIZE,
      // bounds "wait for a free connection in the pool"
      connectionTimeoutMillis: CONNECT_TIMEOUT_MS,
      // bounds "wait for the server to answer a query"
      query_timeout: QUERY_TIMEOUT_MS,
    },
    { schema: 'study' },
  ),
});
```

Two details that cost the auth-service owner an afternoon, so they are worth
repeating:

1. **`query_timeout` must be the client-side option, not `statement_timeout`.**
   pgbouncer runs `pool_mode = transaction` and lists `options` in
   `ignore_startup_parameters` (`services/pgbouncer/pgbouncer.ini.tmpl:25`), so
   `statement_timeout` never reaches Postgres. Neither way of asking the server
   to enforce it gets through the pooler.
2. **`maxRetriesPerRequest` is not a timeout.** It does not bound a connection
   that was accepted and then went silent. Only `commandTimeout` /
   `query_timeout` do.

Reference implementation: `services/auth-service/src/prisma/prisma.service.ts`.

### Verify

```bash
# with the stack up
docker compose exec postgres pg_ctlcluster 17 main stop -m fast   # or: stop postgres
time curl -sk https://localhost:8443/api/study/notes -H "Cookie: session=$TOKEN"
```

Before: ~60 s, `504`. After: a few seconds, and (once defect 3 is fixed) a
`503`.

---

## Defect 2 — a dead database at boot crashes the container

### Where

`services/study-service/src/prisma/prisma.service.ts:20-22`

```ts
async onModuleInit() {
  await this.$connect();
}
```

and the bootstrap guard in `services/study-service/src/main.ts:20-23`:

```ts
void bootstrap().catch((error: unknown) => {
  console.error('Failed to start the application', error);
  process.exitCode = 1;
});
```

### What goes wrong

`$connect()` rejects when the database is down, `onModuleInit` rejects with it,
Nest aborts startup, and the process exits non-zero. `docker-compose.yml` sets
`restart: unless-stopped`, so the container restarts, fails, restarts — a crash
loop for as long as the outage lasts. `docker compose up` shows a service that
never becomes healthy, which looks like study-service is broken rather than
Postgres.

The pool reconnects by itself once Postgres returns, so aborting startup buys
nothing.

### Fix

Distinguish "the URL is wrong" (a real misconfiguration, fail loudly) from "the
database is down right now" (transient, keep running):

```ts
async onModuleInit() {
  try {
    await this.$connect();
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    // A database that is merely DOWN must not abort startup: with
    // restart: unless-stopped that turns a Postgres blip into a crash loop.
    process.stderr.write(
      `Database not reachable at startup, continuing and retrying in the background: ${message}\n`,
    );
  }
}
```

The `throw new Error('DATABASE_URL is required...')` in the constructor
(line 13-15) stays as it is — that one *should* stop the boot.

### Verify

```bash
docker compose stop postgres
docker compose up -d study-service
docker compose ps study-service          # State: running, not Restarting
docker compose start postgres
curl -sk https://localhost:8443/api/study/notes -H "Cookie: session=$TOKEN"
```

---

## Defect 3 — an outage answers `500`, with no classifier and no filter

### Where

- `services/study-service/src/main.ts` — no `app.useGlobalFilters(...)`
  anywhere. Confirmed by grep: the only filter in the whole service tree is the
  one in `chat_system`.
- No `@Catch(...)` class exists in `services/study-service/src/`.

So a Prisma error reaches Nest's default handler and becomes
`500 {"statusCode":500,"message":"Internal server error"}`.

### What goes wrong

A `500` means "this service has a bug". Three consequences:

1. The SPA cannot tell an outage from a defect, so it never offers a retry.
2. Your own logs show `500` with a stack trace for every request during an
   outage, burying the real failures.
3. Anything that calls you directly sees a lie.

### Fix

Copy the two files, then register the filter.

1. `services/auth-service/src/common/prisma-errors.ts` →
   `services/study-service/src/common/prisma-errors.ts`
2. `services/auth-service/src/common/prisma-exception.filter.ts` →
   `services/study-service/src/common/prisma-exception.filter.ts`
3. In `main.ts`:

```ts
import { PrismaExceptionFilter } from './common/prisma-exception.filter.js';
// ...
app.useGlobalFilters(new PrismaExceptionFilter());
```

The classifier already covers the cases you will hit: `P1001`/`P1002`/`P1017`/
`P2024`, SQLSTATE `08P01`/`08006`/`08001`/`57P0x`, `ECONNREFUSED`,
`Connection terminated`, `getaddrinfo` (Docker DNS drops a stopped container's
name, so `docker compose stop pgbouncer` surfaces as
`getaddrinfo EAI_AGAIN pgbouncer`, not as a Prisma code), and
`Query read timeout`.

It answers `503` with:

```json
{ "code": "DB_UNAVAILABLE", "retryAfter": 5,
  "message": "The service is temporarily unavailable. Please try again." }
```

plus `Retry-After: 5`.

### The one thing you must not do

**Do not reuse `code: "DB_UNAVAILABLE"` for the AI provider.** Your
`aicopilot.service.ts:177` already answers `503` when `OPENROUTER_API_KEY` is
missing:

```ts
throw new ServiceUnavailableException('AI service is not configured. Please contact support.');
```

That is correct, and it must stay a *different* code. The frontend gates the
whole app's waiting screen on `DB_UNAVAILABLE`; if a missing API key carried
that code, every user would be shown "the database is down" because of a
misconfiguration. Use `AI_PROVIDER_UNAVAILABLE` for it, and consider adding
`retryAfter` only where a retry can actually help — a missing key never
succeeds on retry.

### Verify

```bash
docker compose stop postgres
curl -ski https://localhost:8443/api/study/notes -H "Cookie: session=$TOKEN"
# expect: 200 + envelope at the edge, and in the study-service log one warn
#         line, not a stack trace

# bypass the gateway to see your own status
docker compose exec nginx wget -qO- --server-response http://study-service:3000/api/study/notes 2>&1 | head -3
# expect: 503 with Retry-After
```

---

## Defect 4 (optional, but it makes the above visible) — no health endpoint

`docker-compose.yml` gives a `healthcheck:` to postgres, pgbouncer, redis,
kafka, auth-service, user-seeder, admin-status and nginx. **study-service has
none**, so Docker reports the container healthy the moment the process starts —
including while every request is failing.

If you add one, split it, because "the process is up" and "it can serve" are
different questions:

- `GET /api/study/health` — liveness. Touch nothing. Answers `200` while the
  process runs.
- `GET /api/study/health/ready` — readiness. Run `SELECT 1` and answer `503`
  when it fails.

Only point the compose healthcheck at the **liveness** one. A readiness probe in
a `healthcheck:` makes Docker restart a container that is working correctly but
temporarily cannot reach its database — the opposite of what you want.

Reference: `services/auth-service/src/health.controller.ts` and the `ping()`
helper in `services/auth-service/src/prisma/prisma.service.ts`.

---

## Checklist

- [ ] `connectionTimeoutMillis` + `query_timeout` + `max` set on the adapter.
- [ ] `onModuleInit` catches the connect error and logs instead of throwing;
      the missing-`DATABASE_URL` throw is still there.
- [ ] `prisma-errors.ts` and `prisma-exception.filter.ts` copied in.
- [ ] `app.useGlobalFilters(new PrismaExceptionFilter())` in `main.ts`.
- [ ] `aicopilot.service.ts` uses a code other than `DB_UNAVAILABLE`.
- [ ] Outage answers `503` + `Retry-After` when called directly, not `500`.
- [ ] Container stays up when Postgres is down at boot.
- [ ] A request during an outage fails in seconds, not 60.
- [ ] Optional: `/health` (liveness) and `/health/ready` (readiness), with the
      compose healthcheck on liveness only.

---

## Related

- `docs-guides/DB-OUTAGE-VERIFICATION.md` — the measurement behind every claim
  above, and the auth-service reference implementation.
- `docs-guides/EDGE-OUTAGE-ENVELOPE.md` — what the gateway does with your status
  once you get it right.
- `docs-guides/services/study-service/README.md` — your service's own docs.
