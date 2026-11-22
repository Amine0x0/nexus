# schedule-service — Postgres outage roadmap

Owner-facing checklist. Scope: what schedule-service does today when Postgres
(or pgbouncer) is unreachable, what is wrong with it, and the smallest change
that fixes it. Background: `docs-guides/DB-OUTAGE-VERIFICATION.md`.

You own `services/schedule-service/`. Nothing here requires touching another
service.

---

## TL;DR

Same three defects as study-service, plus one that is specific to you:

| # | Defect | Effect | Effort |
| --- | --- | --- | --- |
| 1 | No timeouts on the pool | Blackholed database holds a request ~60 s, then nginx `504`. | small |
| 2 | `$connect()` throws during boot | Postgres down at start = **crash loop**. | small |
| 3 | No dependency classifier, no global filter | Outage answers **`500`**. | medium |
| 4 | `POST /schedule/import` does a multi-row write in one shot | An outage mid-import leaves the user with a **partial import and an error** — no way to tell what landed. | medium |

#4 is the one worth thinking about. #1–#3 are copies of work already done in
auth-service.

---

## Defect 1 — no timeouts on the database path

### Where

`services/schedule-service/src/prisma/prisma.service.ts:21-24`

```ts
const adapter = new PrismaPg(
  { connectionString },
  { schema: "schedule" },
);
```

### What goes wrong

`node-postgres` has no default connect timeout and no default query timeout. A
*refused* connection fails fast; a **blackholed** one — container up, packets
dropped, pgbouncer saturated — waits until nginx's `proxy_read_timeout 60s`
fires. Measured at **60.03 s** on the auth service before it was bounded. The
request holds a pool connection for all of it.

### Fix

```ts
const adapter = new PrismaPg(
  {
    connectionString,
    max: 5,
    // bounds "wait for a free connection in the pool"
    connectionTimeoutMillis: 3_000,
    // bounds "wait for the server to answer a query"
    query_timeout: 5_000,
  },
  { schema: "schedule" },
);
```

`query_timeout` must be the client-side option: pgbouncer runs
`pool_mode = transaction` and lists `options` in `ignore_startup_parameters`
(`services/pgbouncer/pgbouncer.ini.tmpl:25`), so a server-side
`statement_timeout` never reaches Postgres.

Reference: `services/auth-service/src/prisma/prisma.service.ts`.

---

## Defect 2 — a dead database at boot crashes the container

### Where

`services/schedule-service/src/prisma/prisma.service.ts:29-31`

```ts
async onModuleInit() {
  await this.$connect();
}
```

and `services/schedule-service/src/main.ts:24`, which is a bare
`await bootstrap();` at module top level — no `.catch`, so a rejected
`$connect()` becomes an unhandled rejection and the process dies.

### What goes wrong

`restart: unless-stopped` in `docker-compose.yml` restarts it, it fails again,
and you get a crash loop for as long as Postgres is down. The pool reconnects by
itself once Postgres returns, so aborting startup achieves nothing except making
the outage look like a broken service.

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

Keep the `throw new Error("DATABASE_URL is required...")` in the constructor
(lines 17-19) — a missing URL *is* a misconfiguration and should stop the boot.

While you are in `main.ts`, wrap the bootstrap so a genuine startup failure is
logged rather than surfacing as an unhandled rejection:

```ts
await bootstrap().catch((error: unknown) => {
  console.error('Failed to start the application', error);
  process.exitCode = 1;
});
```

---

## Defect 3 — an outage answers `500`

### Where

- `services/schedule-service/src/main.ts` — no `app.useGlobalFilters(...)`.
- No `@Catch(...)` class anywhere under `services/schedule-service/src/`.

### What goes wrong

A Prisma error reaches Nest's default handler and becomes
`500 {"statusCode":500,"message":"Internal server error"}`. The client is told
"this service is broken" and never retries; your log shows a stack trace for
every request during the outage, burying real failures.

### Fix

Copy `services/auth-service/src/common/prisma-errors.ts` and
`prisma-exception.filter.ts` into `services/schedule-service/src/common/`, then
in `main.ts`:

```ts
import { PrismaExceptionFilter } from './common/prisma-exception.filter.js';
// ...
app.useGlobalFilters(new PrismaExceptionFilter());
```

The classifier covers `P1001`/`P1002`/`P1017`/`P2024`, SQLSTATE
`08P01`/`08006`/`08001`/`57P0x`, `ECONNREFUSED`, `Connection terminated`,
`getaddrinfo` (Docker DNS drops a stopped container's name, so
`docker compose stop pgbouncer` arrives as `getaddrinfo EAI_AGAIN pgbouncer`
with no Prisma code at all), and `Query read timeout`.

It answers `503` + `Retry-After: 5` with a `DB_UNAVAILABLE` code.

---

## Defect 4 — an outage during `POST /schedule/import` loses the batch

### Where

`services/schedule-service/src/schedule/schedule.controller.ts:50` —
`@Post('import')`.

### What goes wrong

This is the one place where a `503` is not enough. An import is a **bulk
write**: if the database dies halfway through, the client gets an error and has
no way to know which rows landed. Retrying the import duplicates whatever was
committed before the failure. The user is left with a schedule that is neither
the old one nor the new one.

Note also `schedule.controller.ts:48` — the comment there already flags the
route-ordering hazard (`POST /schedule/import` must be declared before
`@Post()`, or it is swallowed). That ordering is correct today; do not
reorder it while editing.

### Fix

Two options, in order of preference.

**A. Wrap the import in one transaction.** If your import is already a single
`createMany`, it is atomic and you can skip this. If it is a loop of writes, put
them in `prisma.$transaction`:

```ts
await this.prisma.$transaction(async (tx) => {
  for (const row of rows) await tx.schedule.create({ data: row });
});
```

A mid-batch outage then rolls back completely, and the `503` is truthful: *no*
part of the import happened, retry the whole thing.

**B. If the batch is too large for one transaction**, make the import
idempotent so a retry is safe. Give each imported row a client-supplied key and
use `createMany({ skipDuplicates: true })`, or upsert on it. Then a retry after
a `503` converges instead of duplicating.

What not to do: leave it as a loop of independent writes that reports an error
and hopes the user does not retry.

### Verify

```bash
docker compose stop postgres
# start an import, watch it fail
curl -ski -X POST https://localhost:8443/api/schedule/import \
  -H "Cookie: session=$TOKEN" -H 'Content-Type: application/json' \
  -d @/tmp/import.json
# expect: 503 + Retry-After (not 500)

docker compose start postgres
# retry the same payload
# expect: either all rows imported once (A), or no duplicates (B)
```

---

## Checklist

- [ ] `connectionTimeoutMillis` + `query_timeout` + `max` on the adapter.
- [ ] `onModuleInit` catches the connect error; missing-URL throw kept.
- [ ] `bootstrap()` wrapped in `.catch`.
- [ ] `prisma-errors.ts` and `prisma-exception.filter.ts` copied in and
      registered.
- [ ] Outage answers `503` + `Retry-After` when called directly, not `500`.
- [ ] Container stays up when Postgres is down at boot.
- [ ] `/schedule/import` is atomic (or idempotent) so an outage mid-batch leaves
      no half-import.
- [ ] Route ordering around `@Post('import')` unchanged.

---

## Related

- `docs-guides/DB-OUTAGE-VERIFICATION.md` — measurements and the auth-service
  reference implementation.
- `docs-guides/EDGE-OUTAGE-ENVELOPE.md` — what the gateway does with your status.
- `docs-guides/services/hassan-service/README.md` — your service's own docs
  (the directory keeps the old name; the service was renamed to
  schedule-service).
