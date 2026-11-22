# dashboard-settings — Postgres outage roadmap

Owner-facing checklist. Scope: what dashboard-settings does today when Postgres
(or pgbouncer) is unreachable, what is wrong with it, and the smallest change
that fixes it. Background: `docs-guides/DB-OUTAGE-VERIFICATION.md`.

You own `services/dashboard-settings/`. Nothing here requires touching another
service.

---

## TL;DR

Your service is the only one in the stack that **lies to the user** during an
outage, and that is the most serious finding in this whole review. Fix #1 first.

| # | Defect | Effect | Effort |
| --- | --- | --- | --- |
| 1 | `catch` blocks **fabricate success** | Saving settings during an outage returns `200 {success: true}` while nothing was written. The user is told their change was saved and it is gone. | small |
| 2 | `getSettings` invents a fake profile | An outage returns a synthetic `profile` with `username` derived from the user tag and `roleTitle: ''` — indistinguishable from real data. | small |
| 3 | No timeouts on the pool | Blackholed database holds a request ~60 s, then nginx `504`. | small |
| 4 | No dependency classifier, no global filter | Outage answers `500` wherever the catch blocks above do not swallow it. | medium |

Defect 1 is a **data-loss bug**, not an outage-handling nit. It is present today
whenever the database is briefly unavailable.

---

## Defect 1 — a failed write is reported as saved

### Where

`services/dashboard-settings/src/settings/settings.service.ts:210-216`

```ts
} catch (error) {
  this.logger.error(`Database error during update: ${(error as Error).message}`);

  return {
    success: true,
    message: 'Settings saved locally',
```

### What goes wrong

The user changes their theme, language or notification preferences. The write
fails because Postgres is down. The service logs the error — and then returns
**`success: true`** with the message "Settings saved locally".

The client therefore:

- closes the settings panel,
- shows a success toast,
- keeps the new values in local state,
- and loses them on the next page load, because nothing was written.

There is no way for the user or for support to tell that the save did not
happen. "Saved locally" is true in the narrow sense that the value survives in
the browser, but the contract this endpoint publishes is that the setting was
persisted.

### Fix

A failed write must fail. Return an error the client can act on:

```ts
} catch (error) {
  this.logger.warn(`Database error during update: ${(error as Error).message}`);
  throw new ServiceUnavailableException({
    code: 'DB_UNAVAILABLE',
    retryAfter: 5,
    message: 'Your settings could not be saved. Please try again.',
  });
}
```

If you genuinely want an offline-first "saved locally" mode, it has to be
explicit — a different status (`202 Accepted`), a different flag
(`persisted: false`), and a visible indicator in the UI. A silent
`success: true` is not that.

### Verify

```bash
docker compose stop postgres
curl -ski -X PATCH https://localhost:8443/api/settings \
  -H "Cookie: session=$TOKEN" -H 'Content-Type: application/json' \
  -d '{"theme":"light"}'
# expect: 503 + Retry-After, NOT 200 {"success":true}

docker compose start postgres
curl -sk https://localhost:8443/api/settings -H "Cookie: session=$TOKEN"
# expect: theme is unchanged (the failed write really did not land)
```

---

## Defect 2 — `getSettings` invents a profile during an outage

### Where

`services/dashboard-settings/src/settings/settings.service.ts:113-130`

```ts
} catch (error) {
  this.logger.warn(`Failed to get settings: ${(error as Error).message}`);

  return {
    profile: {
      username: userTag.replace(/^@/, ''),
      userTag: userTag,
      roleTitle: '',
      email: '',
      status: 'online',
      avatarUrl: '',
    },
    ...
```

### What goes wrong

An outage returns a **plausible-looking** payload: a `username` built from the
user tag, `status: 'online'`, empty strings for everything the database would
have supplied. The client cannot tell this apart from a real profile, so the
settings page renders with wrong data — an empty role, an empty email, no
avatar — and the user may well edit on top of it.

This is the same class of bug as auth-service's old `200 {"user": null}`, which
silently signed users out: **a dependency failure must never be shaped like a
successful answer.**

### Fix

Same shape as defect 1: fail loudly.

```ts
} catch (error) {
  this.logger.warn(`Failed to get settings: ${(error as Error).message}`);
  throw new ServiceUnavailableException({
    code: 'DB_UNAVAILABLE',
    retryAfter: 5,
    message: 'Settings are temporarily unavailable. Please try again.',
  });
}
```

If you have a legitimate "new user with no settings row yet" case, that is a
different branch — `findUnique` returning `null`, not a thrown error. Keep the
defaults for `null`; remove them for `catch`.

### Verify

```bash
docker compose stop postgres
curl -ski https://localhost:8443/api/settings -H "Cookie: session=$TOKEN"
# expect: 503 + Retry-After, NOT a synthetic profile
```

---

## Defect 3 — no timeouts on the database path

### Where

`services/dashboard-settings/src/prisma/prisma.service.ts:20-23`

```ts
const adapter = new PrismaPg(
  { connectionString },
  { schema: 'settings' },
);
```

### What goes wrong

No `connectionTimeoutMillis`, no `query_timeout`, no pool bound. A *refused*
connection fails fast; a **blackholed** one waits until nginx's
`proxy_read_timeout 60s` fires and answers `504`. Measured at **60.03 s** on the
auth service before it was bounded.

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
  { schema: 'settings' },
);
```

`query_timeout` must be client-side: pgbouncer runs `pool_mode = transaction`
and ignores `options` (`services/pgbouncer/pgbouncer.ini.tmpl:25`), so a
server-side `statement_timeout` never gets through.

Reference: `services/auth-service/src/prisma/prisma.service.ts`.

---

## Defect 4 — an outage answers `500` where nothing swallows it

### Where

- `services/dashboard-settings/src/main.ts` — no `app.useGlobalFilters(...)`.
- No `@Catch(...)` class under `services/dashboard-settings/src/`.

### What goes wrong

Wherever a Prisma error is *not* caught by the `try`/`catch` blocks above, it
reaches Nest's default handler and becomes `500`. The client is told the service
is broken and never retries.

### Fix

Copy `services/auth-service/src/common/prisma-errors.ts` and
`prisma-exception.filter.ts` into `services/dashboard-settings/src/common/`,
then in `main.ts`:

```ts
import { PrismaExceptionFilter } from './common/prisma-exception.filter.js';
// ...
app.useGlobalFilters(new PrismaExceptionFilter());
```

The classifier covers `P1001`/`P1002`/`P1017`/`P2024`, SQLSTATE
`08P01`/`08006`/`08001`/`57P0x`, `ECONNREFUSED`, `Connection terminated`,
`getaddrinfo` (Docker DNS drops a stopped container's name, so
`docker compose stop pgbouncer` arrives as `getaddrinfo EAI_AGAIN pgbouncer`),
and `Query read timeout`.

Order matters: fix defects 1 and 2 **first**. A global filter cannot help a
handler that has already swallowed the exception and returned `200`.

---

## One thing you already do right

`services/dashboard-settings/src/prisma/prisma.service.ts:29-44` catches the
boot-time connect error and keeps running:

```ts
try {
  await this.$connect();
  this.isConnected = true;
} catch (err) {
  this.logger.warn(`Could not connect to PostgreSQL: ... Operating with fallback.`);
}
```

That is the behaviour study-service and schedule-service are missing — keep it.
Two notes:

- The word "fallback" in that log now means "we will serve fabricated data",
  which is what defects 1 and 2 fix. Once those are fixed, change the wording to
  "continuing; requests answer 503 until it recovers", so the log does not
  promise something the code no longer does.
- `prisma.service.ts:22` falls back to
  `'postgresql://localhost:5432/app'` when `DATABASE_URL` is unset. That is
  friendly for local development but means a misconfigured container silently
  points at a database that does not exist instead of failing at boot. Consider
  making it fatal outside development.

---

## Checklist

- [ ] `updateSettings` no longer returns `success: true` on a failed write.
- [ ] `getSettings` no longer fabricates a profile on a failed read.
- [ ] Defaults kept for the legitimate "no row yet" (`null`) case.
- [ ] `connectionTimeoutMillis` + `query_timeout` + `max` on the adapter.
- [ ] `prisma-errors.ts` and `prisma-exception.filter.ts` copied in and
      registered.
- [ ] Outage answers `503` + `Retry-After` everywhere, never `200 {success:true}`
      and never a synthetic payload.
- [ ] Log wording at `prisma.service.ts:42` updated to match the new behaviour.
- [ ] A settings write attempted during an outage is genuinely absent afterwards.

---

## Related

- `docs-guides/DB-OUTAGE-VERIFICATION.md` — measurements and the auth-service
  reference implementation.
- `docs-guides/EDGE-OUTAGE-ENVELOPE.md` — what the gateway does with your status.
- `docs-guides/services/dashboard-settings/README.md` — your service's own docs.
