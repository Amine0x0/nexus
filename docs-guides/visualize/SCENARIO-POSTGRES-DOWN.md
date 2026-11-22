# Scenario: Postgres goes down

**The outage that looks healthy.** Postgres stops, pgbouncer stays up, so every
port in the stack is still open and accepting connections. Nothing detects the
outage by connecting to a port. The only thing that notices is a real query.

This is the most interesting scenario in the set because **five different
services behave five different ways**, and only some of them produce the edge
envelope.

Read [`00-ARCHITECTURE-END-TO-END.md`](00-ARCHITECTURE-END-TO-END.md) first.

---

## 1. What actually happens, in one paragraph

The `postgres` container stops. Docker's embedded DNS removes the name
`postgres` from `db-net`, so pgbouncer can no longer resolve its backend. But
pgbouncer itself is still running and still listening on `:6432`, so every
application service's TCP connection to the pooler **still succeeds**. Each
service sends its query, pgbouncer tries to get a server connection, fails, and
returns a cached login error (`SQLSTATE 08P01`, "server login has been
failing") to the client. What each service does with that error is where they
diverge: auth-service classifies it and answers `503`, three services answer
`500`, one answers `200` with fabricated data. nginx then translates the
`5xx`s into the `ok:false` envelope — but it **cannot translate the `200`**,
which is how the settings service silently loses a user's change.

```mermaid
flowchart LR
    PG["postgres<br/>STOPPED"] -.->|"DNS name gone"| PGB["pgbouncer<br/>STILL UP<br/>:6432 accepting"]
    PGB -->|"08P01<br/>server login has been failing"| S1["auth-service"]
    PGB --> S2["study-service"]
    PGB --> S3["schedule-service"]
    PGB --> S4["dashboard-settings"]
    PGB --> S5["chat_system"]
    PGB --> S6["user-seeder"]
    S1 -->|"503 + DB_UNAVAILABLE"| NX["nginx"]
    S2 -->|"500"| NX
    S3 -->|"500"| NX
    S5 -->|"500"| NX
    S6 -->|"503 database_unavailable"| NX
    S4 -->|"200 success:true"| NX
    NX -->|"200 ok:false envelope"| B["browser"]
    NX -->|"200 success:true<br/>NOT translated"| B
    B -->|"waiting screen<br/>session kept"| U["user"]
    B -->|"toast says saved<br/>change is gone"| U

    style PG fill:#7f1d1d,color:#fff
    style PGB fill:#78350f,color:#fff
    style S4 fill:#7f1d1d,color:#fff
```

---

## 2. The reproduction

```bash
docker compose stop postgres
```

That is the whole trigger. `pgbouncer` keeps running (its `depends_on` only
gated *startup*), so this is the "port open, backend gone" case rather than the
easier "connection refused" case.

Verify the shape before reading on:

```bash
# 1. the pooler is still listening
docker compose exec pgbouncer pg_isready -h 127.0.0.1 -p 6432 -U pgbouncer_auth
# 127.0.0.1:6432 - accepting connections      <- looks perfectly healthy

# 2. but a real query fails
docker compose exec pgbouncer psql "postgresql://auth_user@127.0.0.1:6432/app" -c 'SELECT 1'
# ERROR:  server login has been failing, cached error: ...
# SQL state: 08P01
```

Step 1 succeeding while step 2 fails **is the entire bug class**. Anything that
health-checks a port is wrong during this outage.

---

## 3. Full request trace

The clearest path to follow is a signed-in user reloading the page. Everything
else (a save, a dashboard read) is a variation on it.

```mermaid
sequenceDiagram
    autonumber
    participant B as Browser<br/>(React SPA)
    participant N as nginx gateway
    participant A as auth-service
    participant R as redis
    participant P as pgbouncer
    participant DB as postgres

    Note over DB: STOPPED. Name removed from db-net.<br/>pgbouncer still listening on 6432.

    B->>N: GET /api/auth/session<br/>(session cookie)
    Note over N: location /api/auth/<br/>no auth_request on this path
    N->>A: proxy_pass auth_upstream
    A->>A: SessionAuthGuard<br/>validateSession(token)
    A->>R: GET session cache

    alt session is in the Redis cache
        R-->>A: cached identity (sub, role, userTag, expiresAt)
        Note over A: fast path hit — no DB needed yet
    else cache miss or stale entry
        R-->>A: null
        A->>P: SELECT ... FROM auth.sessions JOIN users
        P->>DB: (cannot resolve host)
        P-->>A: ERROR 08P01<br/>server login has been failing
        A->>A: isDependencyUnavailable() → true
        A-->>N: 503<br/>Retry-After: 5<br/>{code:"DB_UNAVAILABLE", retryAfter:5}
        N-->>B: 200 ok:false envelope<br/>X-Upstream-Status: 503
    end

    A->>P: getDataProfile() — the profile, not just the session
    P-->>A: ERROR 08P01
    Note over A: PrismaExceptionFilter<br/>isDependencyUnavailable → 503<br/>logs at WARN, not ERROR
    A-->>N: 503 Retry-After: 5
    N-->>B: 200 {"ok":false,"error":"SERVICE_UNAVAILABLE",<br/>"service":"auth","retryAfter":5}

    B->>B: interceptor sees ok:false<br/>→ reject + dispatch 'db:unavailable'
    B->>B: AuthProvider sets dbDown=true<br/>router unmounted
    Note over B: User sees "Database is recovering"<br/>Session cookie untouched

    loop every 5s → 10s → 20s → 30s (capped)
        B->>N: GET /api/auth/session
        N->>A: proxy_pass
        A->>P: query
        P-->>A: 08P01
        A-->>N: 503
        N-->>B: 200 envelope
        Note over B: stays on the waiting screen,<br/>never sooner than retryAfter
    end
```

### 3.1 Why the Redis cache makes this non-obvious

`validateSession` (`services/auth-service/src/auth/auth.service.ts:286-301`) has
a cache fast path:

```ts
const cached = await this.redis.getJson<...>(cacheKey);
if (cached?.userTag && cached.expiresAt) return cached;
```

So **whether the `auth_request` subrequest succeeds depends on cache state**:

- **Cache hit** → `verify` answers `200`, nginx lets the protected request
  through, and the *upstream* service fails. The envelope's `service` field names
  that upstream (study, chat, …).
- **Cache miss** → `verify` itself needs the database, answers `503`, and nginx's
  `auth_request` turns a non-`200/401/403` subrequest status into a `500` that
  nginx generated itself. Each protected location remaps that with its own
  `error_page 500 =200 @service_unavailable;`.

Both paths end in the same envelope, which is why the frontend only needs to
understand one shape. But it means **the same user action can report a
different `service` in the envelope** depending on whether their session was
warm. Do not treat the `service` field as proof of which container is broken —
use `X-Upstream-Status` and the access log.

### 3.2 What the service logs

auth-service logs **one warning per request**, not a stack trace
(`services/auth-service/src/common/prisma-exception.filter.ts:50-53`):

```
[PrismaExceptionFilter] Database unavailable, answering 503
```

This is deliberate. Before the fix, an outage produced a `500` with a full stack
trace for every request, which buried real errors. The seed worker goes further
and logs **once per outage**, not once per attempt
(`seed-worker.service.ts:82-90`), backing off to one retry a minute.

The other services are not so quiet — they log an unhandled error per request,
which is the symptom that led to this whole investigation.

---

## 4. The five behaviours, side by side

This is the heart of the document. Same database, same error, five different
answers.

```mermaid
flowchart TD
    Q["query fails<br/>SQLSTATE 08P01"] --> C{"does the service<br/>classify it?"}

    C -->|"yes, and has a filter"| AUTH["auth-service<br/>503 + DB_UNAVAILABLE"]
    C -->|"yes, but only in Go"| SEED["user-seeder<br/>503 + database_unavailable"]
    C -->|"no filter at all"| PLAIN["study / schedule / chat<br/>500 Internal Server Error"]
    C -->|"catches and swallows"| SWALLOW["dashboard-settings<br/>200 with fabricated body"]

    AUTH --> EDGE1["nginx: 502/503/504<br/>→ envelope"]
    SEED --> EDGE1
    PLAIN --> EDGE2["nginx: per-location<br/>error_page 500 → envelope"]
    SWALLOW --> NONE["nginx: nothing to translate<br/>it is a 200 with a real body"]

    EDGE1 --> SPA["SPA: envelope → waiting screen<br/>session kept"]
    EDGE2 --> SPA
    NONE --> LOSS["SPA: treats it as success<br/>user's change is gone"]

    style SWALLOW fill:#7f1d1d,color:#fff
    style LOSS fill:#7f1d1d,color:#fff
    style SPA fill:#14532d,color:#fff
```

### auth-service — the reference implementation

| Step | Where |
| --- | --- |
| Query fails with `08P01` | pgbouncer → node-postgres |
| `isDependencyUnavailable` matches the SQLSTATE **text** | `common/prisma-errors.ts:113-141` |
| Filter answers `503` + `Retry-After: 5` + `code: DB_UNAVAILABLE` | `services/auth-service/src/common/prisma-exception.filter.ts:50-68` |
| nginx rewrites `503` → `200` envelope | `snippets/upstream-outage.conf:29` |

Note that the classifier matches on the **message text**, not on a Prisma error
class:

```ts
if (DEPENDENCY_DOWN_SQLSTATE_RE.test(text)) return true;
return (
  text.includes('server login has been failing') ||
  text.includes('Connection terminated') ||
  ...
```

That is why it works here at all. With a driver adapter the error may arrive as
`PrismaClientKnownRequestError` or as an unknown error depending on where it
failed; matching the text sidesteps the question. This is also the bug in
`chat_system`, whose filter catches only one of those classes — see
[`../services/chat_system/DB-OUTAGE-ROADMAP.md`](../services/chat_system/DB-OUTAGE-ROADMAP.md).

### study-service, schedule-service, chat_system — `500`

No global filter. Prisma's error reaches Nest's default handler:

```http
HTTP/1.1 500 Internal Server Error
{"statusCode":500,"message":"Internal server error"}
```

nginx remaps it only because each of those locations adds its own line
(`api-locations.conf:141,157,170,220`):

```nginx
include /etc/nginx/snippets/upstream-outage.conf;   # 502 503 504
error_page 500 =200 @service_unavailable;           # this location's own 500
```

So the **browser** sees the same envelope, but the **service** has recorded a
`500` and anything calling it directly (another service, a test, the admin
status page) still gets `500`. The roadmap documents exist to close that gap.

### dashboard-settings — the one that is not translated

This is the path the envelope cannot help with. During the outage,
`getSettings` catches the error and returns a **fabricated** profile
(`services/dashboard-settings/src/settings/settings.service.ts:113-130`), and `updateSettings` returns
**`success: true`** (`services/dashboard-settings/src/settings/settings.service.ts:210-215`).

```http
HTTP/1.1 200 OK
{"success":true,"message":"Settings saved locally","data":{...}}
```

nginx has nothing to do. There is no `5xx`, no `error_page` match, no envelope.
The SPA's interceptor checks for `ok:false` + `SERVICE_UNAVAILABLE`, does not
find it, and passes the response through as a success.

**The user is told their settings were saved. They were not.** On the next page
load the old values are back. That is data loss, and it is the single most
serious finding in the whole review —
[`../services/dashboard-settings/DB-OUTAGE-ROADMAP.md`](../services/dashboard-settings/DB-OUTAGE-ROADMAP.md).

```mermaid
sequenceDiagram
    autonumber
    participant U as User
    participant B as Browser
    participant N as nginx
    participant S as dashboard-settings
    participant P as pgbouncer

    U->>B: changes theme to light, clicks Save
    B->>N: PATCH /api/settings {"theme":"light"}
    N->>S: proxy_pass (auth_request passed)
    S->>P: UPDATE settings.settings
    P-->>S: ERROR 08P01
    Note over S: catch block swallows it
    S-->>N: 200 {"success":true,"message":"Settings saved locally"}
    N-->>B: 200 (nothing to translate)
    B->>B: interceptor: ok !== false, pass through
    B-->>U: "Settings saved" toast
    Note over U: reloads the page later —<br/>theme is back to dark.<br/>Nothing ever told them.
```

### user-seeder — `503`, correctly

`services/UserSeeder/main.go:96-112` classifies and answers:

```json
{"status":"error","code":"database_unavailable","message":"The database is unavailable"}
```

with `503`. This is the Go-side reference implementation. Note the `code` is
`database_unavailable` (snake_case) — **different from the NestJS
`DB_UNAVAILABLE`**. The SPA gates on the envelope, not on this code, so it works;
but anyone writing a client against both should know they differ.

---

## 5. What the user sees, minute by minute

| Time | What is happening | What the user sees |
| --- | --- | --- |
| t+0s | Postgres stops | nothing yet |
| t+0s | pgbouncer notices its backend is gone | nothing |
| t+~2s | next query fails with `08P01` | a page action fails, or on reload: **"Database is recovering"** |
| t+5s | first recovery poll | same screen, spinner |
| t+15s | poll, backoff doubled | same screen |
| t+35s | poll | same screen |
| t+65s | poll (now capped at 30s) | same screen |
| … | one poll every 30s | same screen |
| recovery | `docker compose start postgres`, pgbouncer reconnects within `server_login_retry=3` | next poll returns the user |
| recovery +≤30s | `dbDown` clears, router mounts | **the app appears, still signed in** |

Two things are worth emphasising:

- **The user is never signed out.** That is the whole point of replacing the
  router rather than letting `ProtectedRoute` run.
- **The tab stops polling when hidden.** Switch to another tab and the requests
  stop, because a hidden tab's retry only consumes a pool connection nobody is
  waiting for. Coming back triggers an immediate attempt.

---

## 6. What the logs show

```bash
# the real status, despite the 200 the browser received
docker compose logs -f gateway | grep 'us=503'
# 172.18.0.1 - - [..] "GET /api/auth/session HTTP/1.1" 200 153 ".." ".." rt=0.012 urt=0.011 us=503 req_id=..

docker compose logs -f auth-service | grep -c 'Database unavailable, answering 503'

# study / schedule / chat are logging real errors here — the gap
docker compose logs -f study-service | grep -i 'prisma\|error'
```

The `us=503` while `$status` is `200` is the access-log signature of this whole
design. `us=` exists precisely because the status can no longer be trusted
(`nginx.conf:22-29`).

---

## 7. Timing: why the auth service answers in seconds and the others do not

This is the difference between a bad outage and an unusable one.

| Service | Client-side bound | Worst case before an answer |
| --- | --- | --- |
| auth-service | `connectionTimeoutMillis: 3000`, `query_timeout: 5000` | ~5 s |
| study-service | **none** | until nginx's `proxy_read_timeout 60s` → `504` |
| schedule-service | **none** | 60 s → `504` |
| chat_system | **none** | 60 s → `504` |
| dashboard-settings | **none** | 60 s → `504` |
| user-seeder | pgx defaults | longer than 60 s |

Those bounds are in `services/auth-service/src/prisma/prisma.service.ts:15-17`.

The others have **no client-side bound at all**, so nginx's `proxy_read_timeout
60s` is the only limit. That number was measured on the **auth service before it
was fixed**: `GET /api/auth/session` returned `504` after `60.026709s`
([`../DEGRADATION-WHEN-POSTGRES-IS-DOWN.md`](../DEGRADATION-WHEN-POSTGRES-IS-DOWN.md)),
which is nginx giving up, not anything the service chose. During those 60
seconds the request holds a pool connection, and there are only five.

The other services have not been re-measured since. Their unbounded wait is a
code fact (`prisma.service.ts` is the only place in the repo that sets
`connectionTimeoutMillis` / `query_timeout`), not a measurement — so treat 60 s
as the expected ceiling rather than a figure read off their logs.

`query_timeout` has to be the **client-side** option. pgbouncer runs
`pool_mode = transaction` and lists `options` in `ignore_startup_parameters`
(`services/pgbouncer/pgbouncer.ini.tmpl:25`), so a server-side
`statement_timeout` never reaches Postgres through the pooler.

```mermaid
gantt
    title One request during a Postgres outage
    dateFormat X
    axisFormat %Ss
    section auth-service (bounded)
    query_timeout fires        :0, 5s
    503 to nginx               :5, 1s
    envelope to browser        :6, 1s
    section study-service (unbounded)
    waiting on a dead socket   :0, 60s
    nginx proxy_read_timeout   :60, 1s
    504 → envelope             :61, 1s
```

---

## 8. Recovery

```mermaid
sequenceDiagram
    autonumber
    participant O as Operator
    participant DB as postgres
    participant P as pgbouncer
    participant A as auth-service
    participant B as Browser

    O->>DB: docker compose start postgres
    Note over DB: initdb data on the volume,<br/>TCP listener up in a few seconds
    P->>DB: retry server login (server_login_retry = 3s)
    DB-->>P: authenticated, pool refilled
    Note over P: cached 08P01 error cleared

    B->>A: next recovery poll (≤30s away)
    A->>P: SELECT session / profile
    P-->>A: rows
    A-->>B: 200 {user:{...}, expiresAt}
    B->>B: dbDown = false, retryFloor = 0
    Note over B: router mounts, app appears<br/>user was signed in the whole time
```

There is nothing to restart. pgbouncer reconnects on its own, and every service
keeps running because `$connect()` failures at boot are tolerated
(`services/auth-service/src/prisma/prisma.service.ts:52-61`) — the pool reconnects when the database returns.

If you *do* restart a service during an outage, it comes up and serves `503`s
rather than crash-looping, which is the behaviour
`restart: unless-stopped` needs. study-service and schedule-service do not have
that yet: their `$connect()` throws in `onModuleInit`, so a restart during an
outage is a crash loop.

---

## 9. How to tell this apart from "pgbouncer is down"

Both produce `503`s. The signatures differ:

| | Postgres down, pgbouncer up | pgbouncer down |
| --- | --- | --- |
| `pg_isready -p 6432` | **accepting** (lies) | connection refused |
| error text | `08P01 server login has been failing` | `getaddrinfo ENOTFOUND pgbouncer` |
| client connect | succeeds | fails immediately |
| detection | needs a real query | a port check works |

The pgbouncer case is [`SCENARIO-PGBOUNCER-DOWN.md`](SCENARIO-PGBOUNCER-DOWN.md).

---

## 10. Summary

| Layer | Correct behaviour | What happens today |
| --- | --- | --- |
| Postgres | — | stopped |
| pgbouncer | accept, fail the query honestly | does exactly that |
| auth-service | `503` + `DB_UNAVAILABLE`, fast | ✅ correct, ~5 s |
| user-seeder | `503` + `database_unavailable` | ✅ correct |
| study-service | `503` | ❌ `500`, and 60 s if blackholed |
| schedule-service | `503` | ❌ `500`, and 60 s |
| chat_system | `503` | ❌ `500` (filter catches the wrong class) |
| dashboard-settings | `503` | ❌ **`200 success:true` — data loss** |
| nginx | one envelope for the browser | ✅ correct, but cannot help a `200` |
| SPA | waiting screen, keep the session | ✅ correct |
| admin status page | report the database down | ❌ reports "operational" (TCP dial) |

The green cells are why the user does not get signed out during a database
outage. The red cells are what
[`../services/README-OUTAGE-ROADMAPS.md`](../services/README-OUTAGE-ROADMAPS.md)
asks the other owners to fix.
