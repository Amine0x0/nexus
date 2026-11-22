# Postgres outage: verification report and fix roadmap

This report answers the questions in `instructions.txt`:

1. Are the fixes we made valid and correct?
2. What happens to an **already authorized user** when the database goes down?
3. What happens **after the Redis cache entry expires**?
4. How do the **other services** behave, and how must their owners fix the `5xx`?

Every claim below is marked with how it was established:

- **measured** — reproduced against the running stack (auth-service + Postgres +
  Redis + nginx), with the command and the observed result.
- **from code** — read in the source, not executed.
- **inferred** — a conclusion that follows from the two above but was not run.

---

## 1. Verdict

The auth-service fix is **correct**. A Postgres outage no longer signs a user
out and no longer produces a `500` on the auth surface.

Two real defects were found and are fixed in this commit:

| # | Defect | Where | Severity |
| --- | --- | --- | --- |
| 1 | A **hung** Redis (accepts the socket, stops answering) made session validation hang forever. A *refused* Redis was already handled. | `services/auth-service/src/redis/redis.service.ts` | high — it defeats the whole fallback |
| 2 | The gateway's `error_page 500 =200 @service_unavailable` on the study/schedule/settings/chat locations is **inert**. Without `proxy_intercept_errors on`, nginx passes the upstream `500` straight to the browser. | `services/gateway/snippets/api-locations.conf` | medium — the "no console errors" goal silently fails on those routes |

Defect 1 is fixed here. Defect 2 is **documented, not fixed**, because
`snippets/api-locations.conf` is the gateway owner's file and the fix changes
what every other service's errors look like. The one-line fix is in §7.

---

## 2. How a session is validated

The whole outage behaviour follows from this path. `validateSession()`
(`src/auth/auth.service.ts`) has two paths:

```
GET /api/auth/session   (or any protected route via auth_request)
        │
        ├─ 1. Redis  GET auth:session:<sha256(token)>
        │      hit  → return the cached identity.        ← no database at all
        │      miss → step 2
        │
        └─ 2. Postgres  SELECT session JOIN user WHERE tokenHash = sha256(token)
               row  → rebuild the identity, cache it for min(300s, session TTL)
               none → null  → the caller answers 401
               error → propagates → PrismaExceptionFilter answers 503
```

Two properties make the fix work, and both are present in the code:

- **The cache key is the token hash, never the raw cookie**
  (`src/redis/cache-keys.ts`). A Redis dump cannot be replayed as a session.
- **A dependency error is never turned into a `401`.** The guard
  (`src/auth/session-auth.guard.ts`) only answers `401` when
  `validateSession` returns `null`. When Prisma throws, the exception reaches
  `PrismaExceptionFilter`, which answers `503` + `Retry-After`. This is the
  single most important detail: `401` means "sign in again", `503` means "wait",
  and the code never confuses them. **from code**

The filter body is the marker the frontend gates on:

```json
{ "code": "DB_UNAVAILABLE", "retryAfter": 5,
  "message": "The service is temporarily unavailable. Please try again." }
```

with the header `Retry-After: 5`.

---

## 3. Measured behaviour

Test user `TAG-123` / `tester`, session row `sess-1`, cookie
`session=testtoken1234567890`. Postgres was stopped with
`pg_ctlcluster 17 main stop -m fast`, which is the closest local equivalent of
the container dying.

### 3.1 The core matrix

| Scenario | Result | Time | Status |
| --- | --- | --- | --- |
| Healthy | `200` + user payload | 11 ms | **measured** |
| DB down, cache **warm** | `200` + user payload | **2.1 ms** | **measured** |
| DB down, cache **cold** | `503` + `Retry-After: 5` + `retryAfter:5` | **4.4 ms** | **measured** |
| DB down, cache cold, then DB restored | `200`, **same cookie, no re-login** | 5 ms | **measured** |
| Redis down, DB up | `200` | 12 ms | **measured** |
| Redis **hung**, DB up (before fix) | **no response, >30 s** | — | **measured** |
| Redis **hung**, DB up (after fix) | `200` | 4.0 s | **measured** |
| Redis down **and** DB down | `503` + `Retry-After: 5` | 3.1 ms | **measured** |

Readiness reports the two dependencies independently, which is what an
orchestrator needs to tell "auth is up" from "auth can serve":

```
{"status":"unavailable","dependencies":{"database":"down","cache":"up"}}
{"status":"unavailable","dependencies":{"database":"down","cache":"down"}}
```

### 3.2 Through the gateway

`auth_request` sends every protected request to `/api/auth/verify`. That
subrequest returns `503` while the database is down, and nginx's
`upstream-outage.conf` turns it into the envelope:

```http
HTTP/1.1 200 OK
Retry-After: 5
X-Upstream-Status: 503

{"ok":false,"error":"SERVICE_UNAVAILABLE","service":"auth","retryAfter":5,...}
```

The real status survives in the access log as `us=503`, so operators lose
nothing. **measured**

---

## 4. Timeline for a user who is already signed in

This is the answer to "check the behavior of an authorized user inside the app
when the db is down".

| When | What the user sees | Why |
| --- | --- | --- |
| DB dies, cache still warm (up to 5 min) | **Nothing changes.** Pages load normally. | Session reads never touch the database. |
| A cache entry lapses while the DB is still down | The **waiting screen** ("temporarily unavailable", retry button). The session is **kept**. | Cold read → Prisma error → `503` + `DB_UNAVAILABLE` → `AuthContext` sets `dbDown` and **replaces the route tree**, so `ProtectedRoute` never runs and cannot redirect to `/auth`. |
| While waiting | A backoff poll every 1 s → 2 s → … capped, floored by `Retry-After`. A hidden tab does not poll. | `AuthContext` recovery effect. |
| DB returns | The next successful read clears `dbDown`, the route tree mounts again, **the user is still on the page they were on**. | `setDbDown(false)` only on a successful read. |

The single design decision that makes this work is in `AuthContext.tsx`:

> Replacing children is what makes this airtight: while `dbDown`, the router
> never mounts, so `ProtectedRoute` cannot redirect to `/auth` and the session
> survives the outage.

**measured** end to end: the cold-cache request returned the envelope, not a
`401`, and the same cookie returned `200` after Postgres came back.

### 4.1 What about the cache expiring during a long outage?

A 5-minute outage longer than the TTL is exactly the cold-cache row above: the
user moves to the waiting screen and **stays signed in**. This is the intended
behaviour, and it is the reason the cache TTL is capped to the session's
remaining lifetime (`min(300s, remainingS)`) — a cached identity can never
outlive the row it came from. **from code**

The one thing the design deliberately does **not** do is serve stale sessions
indefinitely. If Redis and Postgres are both down past the TTL, the user waits;
they are never silently authenticated against a database nobody can read.

---

## 5. Fix 1 — a hung Redis stalled every session read

### The bug

`RedisService` was configured with `maxRetriesPerRequest: 1` and no
`commandTimeout`. Those are different failures:

- **refused** connection (process gone) → ioredis errors immediately → handled.
- **stalled** connection (process alive, socket accepted, no reply: paused,
  swapping, a hung proxy, a `SIGSTOP`) → the `GET` stays pending **forever**.

Because `validateSession` awaits the cache read before it ever considers the
database, a stalled Redis hung the entire request, so the Postgres fallback was
never reached.

### Reproduction

A fake Redis that completes the handshake and then never answers `GET`
(`/tmp/fakeredis.py` in the session):

```
HUNG on b'get'
HTTP=000 time=30.005237      # curl gave up; the service never answered
```

A real Redis that is stopped does **not** reproduce this, which is why the
existing test passed.

### The fix

`src/redis/redis.service.ts`:

```ts
commandTimeout: 1000,
connectTimeout: 2000,
```

After the fix the same request:

```
HTTP=200 time=4.037049       # one 1 s cache timeout, then the database answers
```

4 s rather than ~1 s because ioredis retries the command once
(`maxRetriesPerRequest: 1`) before giving up. That is acceptable for a cache
miss, and it is bounded — which is the point.

### Regression test

`src/redis/redis.service.spec.ts` starts a **real** silent TCP server on an
ephemeral port (no mock) and asserts `get()` resolves as a miss in under 5 s.
Verified to fail without the fix:

```
× gives up on a stalled connection instead of hanging the caller 5019ms
Error: Test timed out in 5000ms.
```

and to pass with it. Suite: **58 passed**; `npm run verify` (typecheck, oxlint,
prettier, knip, tests) is green.

---

## 6. What the other services do today

`grep` for `useGlobalFilters` / `APP_FILTER` across the other services:

| Service | Global Prisma filter | Result when Postgres is down |
| --- | --- | --- |
| study-service | **none** | `500` |
| schedule-service | **none** | `500` |
| dashboard-settings | **none** | **`200 {success: true}` on a failed write** (see below) — and `500` where nothing catches it |
| chat_system | `PrismaExceptionFilter`, but `@Catch(PrismaClientKnownRequestError)` only | `500` — a dead database raises `PrismaClientInitializationError` (`P1001`), which is a different class, so it is not caught |

Two services are not NestJS and are absent from this table on purpose:
`UserSeeder` is Go with `pgx` and already answers `503
{database_unavailable}` correctly; `status-service` is Go and has no database.

**dashboard-settings is worse than a `500`.** Its handlers catch the database
error and return a successful-looking payload:

- `services/dashboard-settings/src/settings/settings.service.ts:210-215` — a
  failed **write** returns `{success: true, message: 'Settings saved locally'}`.
  The user is told their change was saved and it is gone. This is data loss, not
  an outage-handling nit.
- `services/dashboard-settings/src/settings/settings.service.ts:113-130` — a
  failed **read** returns a synthetic profile (`username` derived from the user
  tag, `roleTitle: ''`, `status: 'online'`) that the client cannot tell apart
  from real data.

This is the same class of bug as auth-service's old `200 {"user": null}`, which
silently signed users out. A dependency failure must never be shaped like a
successful answer. Detail:
[`services/dashboard-settings/DB-OUTAGE-ROADMAP.md`](services/dashboard-settings/DB-OUTAGE-ROADMAP.md).

**measured** for the shape: a minimal Nest app with the same dependencies and no
global filter answers

```
HTTP/1.1 500 Internal Server Error
{"statusCode":500,"message":"Internal server error"}
```

**from code** for the cause: `P1001` is a `PrismaClientInitializationError`.
`chat_system`'s filter maps only `P2002`/`P2003`/`P2025` and catches only
`PrismaClientKnownRequestError`, so the initialization error escapes to Nest's
default handler.

### Why `500` is the wrong answer

`500` tells every client "this service has a bug", so the SPA shows a generic
error and, in `axiosInstance`, only a `401` triggers a sign-out while a `500`
just rejects. The outage becomes indistinguishable from a real defect, and
nobody learns to retry. `503` + `Retry-After` is the honest answer for "my
dependency is gone".

---

## 7. Roadmap for the other services

Each service has its own document now, naming the defect in that service's code
with file and line, and the smallest change that fixes it:

| Service | Document |
| --- | --- |
| study-service | [`services/study-service/DB-OUTAGE-ROADMAP.md`](services/study-service/DB-OUTAGE-ROADMAP.md) |
| schedule-service | [`services/schedule-service/DB-OUTAGE-ROADMAP.md`](services/schedule-service/DB-OUTAGE-ROADMAP.md) |
| dashboard-settings | [`services/dashboard-settings/DB-OUTAGE-ROADMAP.md`](services/dashboard-settings/DB-OUTAGE-ROADMAP.md) |
| chat_system | [`services/chat_system/DB-OUTAGE-ROADMAP.md`](services/chat_system/DB-OUTAGE-ROADMAP.md) |
| UserSeeder | [`services/UserSeeder/DB-OUTAGE-ROADMAP.md`](services/UserSeeder/DB-OUTAGE-ROADMAP.md) |
| status-service | [`services/status-service/DB-OUTAGE-ROADMAP.md`](services/status-service/DB-OUTAGE-ROADMAP.md) |

Index and reading order: [`services/README-OUTAGE-ROADMAPS.md`](services/README-OUTAGE-ROADMAPS.md).

The summary below is the shape all of them share. It is not a substitute for the
per-service documents, which carry the file and line for each defect.

**Note on the language split.** §6 and this section were originally written as if
every service were NestJS with Prisma. Two are not: `UserSeeder` and
`status-service` are Go. `UserSeeder` uses `pgx` and already classifies
dependency errors correctly; `status-service` has no database at all and proxies
to other services. Their documents do not tell them to copy a Prisma filter.

### Step 1 — classify dependency errors (each service owner)

Copy the classifier from
`services/auth-service/src/common/prisma-errors.ts` and register a global
filter in `main.ts`:

```ts
app.useGlobalFilters(new PrismaExceptionFilter());
```

The filter must answer, for `P1001`, `P1002`, `P1017`, `P2024`, `ECONNREFUSED`,
`Connection terminated`, `Query read timeout`:

```json
{ "code": "DB_UNAVAILABLE", "retryAfter": 5,
  "message": "The service is temporarily unavailable. Please try again." }
```

with status `503` and a `Retry-After: 5` header.

Rules that matter more than the code:

1. **Never answer `200 {user: null}` for a database error.** That is a silent
   sign-out and it is worse than a `500`.
2. **Never reuse `code: "DB_UNAVAILABLE"`** for capacity or provider problems.
   study-service answers `503` when `OPENROUTER_API_KEY` is missing; if that
   carried `DB_UNAVAILABLE`, the whole app would show the waiting screen for a
   misconfiguration. Use a distinct code such as `AI_PROVIDER_UNAVAILABLE`.
3. **Keep `401`/`403` for identity and permission.** Only a real authentication
   failure is a `401`.
4. **Add a client-side timeout.** Auth-service sets
   `connectionTimeoutMillis: 3000` and `query_timeout: 5000`
   (`src/prisma/prisma.service.ts`). Without them a blackholed database hangs
   the request until the client gives up — **measured**: a database pointed at
   `10.255.255.1` never answered. `query_timeout` is the client-side one
   because pgbouncer rejects `statement_timeout` in transaction pooling mode.

### Step 2 — let the edge rewrite the status (gateway owner) — **done**

This step was the gap that made everything else visible to users, and it is now
closed in the gateway. The five non-auth locations had
`error_page 500 =200 @service_unavailable;` but no interception, so the directive
did nothing for a status the upstream produced:

```
location /api/study/            { ... error_page 500 =200 @service_unavailable; ... }
location /api/study/aicopilot   { ... error_page 500 =200 @service_unavailable; ... }
location /api/schedule          { ... }
location /api/settings          { ... }
location /api/dashboard         { ... }
location /api/admin-status/     { ... }
location /api/                  { ... }   # chat
```

**measured before the fix**: a study-shaped upstream answering `500` reached the
browser as a raw `500`, and `503`/`504` likewise:

```
{"statusCode":500,"message":"Internal server error"}   HTTP=500
{"statusCode":503,"message":"Internal server error"}   HTTP=503
{"statusCode":504,"message":"Internal server error"}   HTTP=504
```

Each location now includes `snippets/upstream-outage.conf`, which turns on
interception and registers `502 503 504`. `500` stays a per-location line
because only the location knows whether its service maps a dead database to
`503` itself:

```nginx
include /etc/nginx/snippets/upstream-outage.conf;   # proxy_intercept_errors on;
                                                    # error_page 502 503 504 =200 …
error_page 500 =200 @service_unavailable;           # non-auth services only
```

**measured after the fix** (real config, session warm so `auth_request` passes):

```
upstream status  ->  client sees
500              ->  200 {"ok":false,...,"service":"study"}
502              ->  200 {"ok":false,...,"service":"study"}
503              ->  200 {"ok":false,...,"service":"study"}
504              ->  200 {"ok":false,...,"service":"study"}
```

The auth location deliberately keeps `500` out. `prisma-exception.filter.ts`
already maps auth's own outage to `503`, so an auth `500` is a real bug and must
stay visible:

```
upstream status  ->  client sees
500              ->  500 (passed through)
503              ->  200 {"ok":false,...,"service":"auth"}
```

### Step 3 — two gateway details to fix while you are there — **done**

- **`@service_unavailable` hardcoded `"service":"auth"`.** A study-service
  outage therefore told the SPA the auth service was down. The frontend keys
  only on `error: "SERVICE_UNAVAILABLE"`, so nothing broke, but the field was
  misleading. It now comes from a `$outage_service` map in
  `conf.d/upstreams.conf` keyed on `$request_uri`. It has to be a `map`, not a
  `set`: the `error_page` internal redirect re-evaluates the location, and a
  `set` variable is reset to the server-level default there.
- **`X-Upstream-Status` was missing on one intercepted response.** Re-checked
  with `curl -D-` against the final config: the header is present on every
  intercepted response (`x-upstream-status: 503`), alongside `Retry-After: 5`
  and `Cache-Control: no-store`.

---

---

## 9. Reproducing this report

```bash
# 1. boot the slice
make dev

# 2. seed a session (see docs-guides/DEV-MODE-STACK.md for the user)

# 3. healthy
curl -sk -H "Cookie: session=$TOKEN" https://localhost:8443/api/auth/session

# 4. warm the cache, then kill Postgres
docker compose stop postgres pgbouncer
curl -sk -H "Cookie: session=$TOKEN" https://localhost:8443/api/auth/session   # 200

# 5. force the cold path (the TTL boundary)
docker compose exec redis redis-cli --scan --pattern 'auth:session:*' | xargs -r docker compose exec redis redis-cli del
curl -ski -H "Cookie: session=$TOKEN" https://localhost:8443/api/auth/session  # 200 + envelope, X-Upstream-Status: 503

# 6. recover
docker compose start postgres pgbouncer
curl -sk -H "Cookie: session=$TOKEN" https://localhost:8443/api/auth/session   # 200, same cookie
```

Watch `docker compose logs -f auth-service` for
`Database unavailable, answering 503` and confirm it is a `warn`, never an
`error` with a stack trace.

---

## 10. Open items

Done in this pass (gateway owner):

- [x] Add `proxy_intercept_errors on;` to the non-auth locations (§7 step 2).
      All six now include `snippets/upstream-outage.conf`, and `admin-status`
      gained the include it never had.
- [x] Replace the hardcoded `"service":"auth"` in `@service_unavailable` with
      the `$outage_service` map.
- [x] Confirm `X-Upstream-Status` is present on every intercepted response.

Still open:

- [ ] Give study / schedule / dashboard-settings a dependency classifier
      (§7 step 1) — their owners; `chat_system` needs its filter widened to
      `PrismaClientInitializationError`.
      **Not blocking the user-visible behaviour any more**: the edge now turns
      their `500` into the envelope. It still matters for anything that calls
      those services directly (another service, a test, `curl` at the container)
      and for the log, where a real bug and an outage look identical.
- [ ] `pgbouncer query_wait_timeout=120` exceeds nginx's `proxy_read_timeout
      60s`, so a saturated pool surfaces as a `504` before pgbouncer's own
      error. Lower it below 60 s. This is the next real latency bug: it is why
      a saturated pool still costs the user 60 seconds before the envelope.
- [ ] Add a pre-commit hook and a CI job (§8.3).
- [ ] `frontend/` has no `.vscode/` and no prettier, so `oxc.oxc-vscode` plus
      `oxlint` is the whole story there; the auth-service settings do not apply
      to it.
