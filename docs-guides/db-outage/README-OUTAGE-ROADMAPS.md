# Per-service outage roadmaps

`docs-guides/DB-OUTAGE-VERIFICATION.md` establishes *what* is wrong across the
stack. These documents are the per-service follow-up: each one names the defect
in that service's own code, with file and line, and the smallest change that
fixes it.

One file per service, owned by that service's developer:

| Service | Document | The headline defect |
| --- | --- | --- |
| study-service | [`study-service/DB-OUTAGE-ROADMAP.md`](study-service/DB-OUTAGE-ROADMAP.md) | No timeouts, crashes at boot, answers `500`. |
| schedule-service | [`schedule-service/DB-OUTAGE-ROADMAP.md`](schedule-service/DB-OUTAGE-ROADMAP.md) | Same three, plus a non-atomic import. |
| dashboard-settings | [`dashboard-settings/DB-OUTAGE-ROADMAP.md`](dashboard-settings/DB-OUTAGE-ROADMAP.md) | **Fabricates `success: true` on a failed write** — data loss. |
| chat_system | [`chat_system/DB-OUTAGE-ROADMAP.md`](chat_system/DB-OUTAGE-ROADMAP.md) | Filter catches the wrong Prisma class, so it never fires. |
| UserSeeder | [`UserSeeder/DB-OUTAGE-ROADMAP.md`](UserSeeder/DB-OUTAGE-ROADMAP.md) | Mostly correct already; missing pool bounds and `/health`. |
| status-service | [`status-service/DB-OUTAGE-ROADMAP.md`](status-service/DB-OUTAGE-ROADMAP.md) | The status page reports `operational` during an outage. |

## Read them in this order

1. **dashboard-settings** — the only defect that loses user data. It is also the
   smallest fix: stop returning `success: true` from a `catch`.
2. **study-service** and **schedule-service** — no timeouts, so an outage costs a
   user 60 seconds before anything happens, and a dead database at boot turns
   into a crash loop.
3. **chat_system** — a one-line `@Catch()` change, but the filter must then be
   careful to forward `HttpException` untouched.
4. **status-service** — the admin page that lies. Lower severity, high
   embarrassment during an incident.
5. **UserSeeder** — already the reference implementation for Go. Three gaps.

## The shape of every fix

All six documents converge on the same two rules. They are worth stating once:

1. **A dependency failure is never shaped like a successful answer.** No
   `200 {user: null}`, no `200 {success: true}`, no synthetic profile. A dead
   database is a `503`, because the request may succeed later and the client
   should retry rather than treat it as a bug.
2. **Bound the wait.** `connectionTimeoutMillis` and `query_timeout` on the
   client, not `statement_timeout` on the server: pgbouncer runs
   `pool_mode = transaction` and lists `options` in `ignore_startup_parameters`
   (`services/pgbouncer/pgbouncer.ini.tmpl:25`), so a server-side timeout never
   gets through the pooler. Without a client bound, nginx's
   `proxy_read_timeout 60s` is the only limit, and the user waits the full
   minute.

The reference implementation of both is
`services/auth-service/src/prisma/prisma.service.ts` and
`services/auth-service/src/common/prisma-exception.filter.ts`. Copy from them
rather than inventing a new shape.

## Why this is worth doing even though the gateway hides it

The gateway rewrites every `/api/` `5xx` into a `200 {"ok":false,...}` envelope
(`services/gateway/snippets/upstream-outage.conf`), so **the browser already
stops showing console errors**. It is tempting to call the job done there. Three
reasons it is not:

- Anything calling a service **directly** — another service, an e2e test, `curl`
  at the container, the admin status page — still sees the raw `5xx`.
- The service's **log** still records an outage as `500` with a stack trace, so
  a real bug and a dead database look identical while you are debugging.
- The envelope tells the SPA `retryAfter: 5` regardless, so the client invites a
  retry of a request the service answered as though it were broken.
