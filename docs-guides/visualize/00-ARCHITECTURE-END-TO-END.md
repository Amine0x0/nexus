# The stack, end to end

Read this first. The three scenario documents assume the topology and the rules
described here.

Every box below is a real container in `docker-compose.yml`, and every arrow is
a real network call. The point of this document is to show **where a request
physically goes**, so that when one dependency dies you can say exactly which
arrow breaks and what the user sees because of it.

---

## 1. Who talks to whom

```mermaid
flowchart TB
    subgraph client["The user's machine"]
        BROWSER["Browser<br/>React SPA (Vite build)<br/>frontend/src"]
    end

    subgraph edge["Edge - the only published port"]
        NGINX["nginx gateway<br/>container: nexus_gateway<br/>publishes HTTPS :8443"]
    end

    subgraph apps["Application services - nexus-net"]
        AUTH["auth-service<br/>NestJS :3333"]
        STUDY["study-service<br/>NestJS :3000"]
        SCHED["schedule-service<br/>NestJS :3002"]
        SETTINGS["dashboard-settings<br/>NestJS :3005"]
        CHAT["chat_system<br/>NestJS :3000 / :3001 ws"]
        STATUS["admin-status<br/>Go :8080"]
    end

    subgraph data["Data services"]
        SEEDER["user-seeder<br/>Go + Fiber :6969"]
        REDIS["redis :6379"]
        PGB["pgbouncer :6432<br/>pool_mode = transaction"]
        PG[("postgres:16<br/>:5432<br/>schemas: auth study<br/>schedule settings chat")]
    end

    BROWSER -->|"HTTPS 443 to host<br/>:8443 published"| NGINX
    NGINX -->|"/api/auth/*"| AUTH
    NGINX -->|"/api/study/*"| STUDY
    NGINX -->|"/api/schedule"| SCHED
    NGINX -->|"/api/settings<br/>/api/dashboard"| SETTINGS
    NGINX -->|"/api/*<br/>(catch-all)"| CHAT
    NGINX -->|"/api/admin-status/*"| STATUS
    NGINX -->|"static SPA"| BROWSER

    AUTH -->|"sessions, users<br/>seed_outbox"| PGB
    STUDY --> PGB
    SCHED --> PGB
    SETTINGS --> PGB
    CHAT --> PGB
    SEEDER --> PGB

    AUTH -->|"session cache"| REDIS
    AUTH -->|"POST /seed<br/>GET /dashboard"| SEEDER
    SETTINGS -->|"GET /dashboard"| SEEDER
    STATUS -->|"GET /api/auth/verify"| AUTH
    STATUS -->|"GET /users"| SEEDER

    PGB --> PG
```

Two things about that picture are easy to get wrong and they drive every
scenario that follows.

### Every service reaches Postgres *through* pgbouncer

No application service connects to `postgres:5432` directly. Their DSNs all
point at the pooler (`docker-compose.yml`):

```
auth-service    postgresql://auth_user:...@pgbouncer:6432/app?schema=auth
study-service   postgresql://study_user:...@pgbouncer:6432/app?schema=study
schedule        postgresql://schedule_user:...@pgbouncer:6432/app?schema=schedule
dashboard-set.  postgresql://settings_user:...@pgbouncer:6432/app?schema=settings
chat_system     postgresql://chat_user:...@pgbouncer:6432/app?schema=chat
user-seeder     postgresql://seeder_user:...@pgbouncer:6432/app
```

So there are **two** different "the database is down" situations, and they fail
differently:

| What is down | The service sees | How fast |
| --- | --- | --- |
| **pgbouncer** | `getaddrinfo ENOTFOUND pgbouncer` — Docker DNS drops a stopped container's name | fast, then 503 |
| **postgres** (pgbouncer alive) | a socket that accepts, then `08P01 server login has been failing` | slower, then 503 |

That second row is the important one: **the port stays open**. Anything that
decides health by connecting to a port — the admin status page, a naive
`pg_isready`-style check — keeps reporting "fine" while every query fails. This
is exactly the bug described in
[`../services/status-service/DB-OUTAGE-ROADMAP.md`](../services/status-service/DB-OUTAGE-ROADMAP.md).

### There are three independent layers of "is it up"

They answer different questions and it matters which one you are looking at:

| Layer | Question | Where |
| --- | --- | --- |
| Liveness | is the process running? | `GET /api/health` → auth-service, touches nothing |
| Readiness | can it serve a request that needs the DB? | `GET /api/health/ready` → runs `SELECT 1` |
| The edge envelope | what does the **browser** get when the answer is "no"? | `@service_unavailable` in nginx |

Only auth-service has the first two today. The third applies to every `/api/`
route.

---

## 2. The one rule that shapes everything: the edge never sends a 5xx to the browser

The project rule is "no console errors". A browser logs every non-2xx response
to the console and JavaScript cannot suppress that line. So the gateway
**rewrites** an upstream outage into a `200` whose body says the call did not
happen.

`services/gateway/snippets/upstream-outage.conf:28-29`:

```nginx
proxy_intercept_errors on;
error_page 502 503 504 =200 @service_unavailable;
```

and the named location that answers (`api-locations.conf:35-46`):

```nginx
location @service_unavailable {
    default_type application/json;
    add_header Cache-Control "no-store" always;
    add_header Retry-After 5 always;
    add_header X-Upstream-Status $upstream_status always;
    return 200 '{"ok":false,"error":"SERVICE_UNAVAILABLE","service":"$outage_service","retryAfter":5,"message":"This feature is temporarily unavailable. Please try again shortly."}';
}
```

The response the browser actually receives:

```http
HTTP/1.1 200 OK
Content-Type: application/json
Cache-Control: no-store
Retry-After: 5
X-Upstream-Status: 503

{"ok":false,"error":"SERVICE_UNAVAILABLE","service":"auth","retryAfter":5,
 "message":"This feature is temporarily unavailable. Please try again shortly."}
```

Four details that matter:

1. **`proxy_intercept_errors on` is required.** Without it, nginx only remaps
   statuses it generated itself, not ones the upstream returned.
2. **`500` is not in the list.** A `500` means a real bug and must stay visible.
   Services that have no dependency filter add their own
   `error_page 500 =200 @service_unavailable;` in the location instead.
3. **`service` comes from a map, not a literal** (`conf.d/upstreams.conf:84-92`),
   so a study outage is not reported as an auth one:

   ```nginx
   map $request_uri $outage_service {
       default             "chat";
       ~^/api/auth         "auth";
       ~^/api/study        "study";
       ~^/api/schedule     "schedule";
       ~^/api/settings     "settings";
       ~^/api/dashboard    "settings";
       ~^/api/admin-status "status";
   }
   ```

4. **The real status is not lost.** It is in `X-Upstream-Status` and in the
   access log, which records `us=$upstream_status` (`nginx.conf:29`) precisely
   because `$status` now reads `200` for an outage.

The exact byte counts, for anyone matching against a packet capture:

| `service` value | Body length |
| --- | --- |
| `auth` | 153 bytes |
| `chat` | 153 bytes |
| `study` | 154 bytes |
| `status` | 155 bytes |
| `schedule` | 157 bytes |
| `settings` | 157 bytes |

---

## 3. What the browser does with that envelope

The SPA does not trust a `200`. `frontend/src/api/auth/axiosInstance.ts:64-84`
inspects the body and **rejects anyway**:

```ts
axiosInstance.interceptors.response.use(
  (response) => {
    const envelope = outageEnvelope(response.data);   // ok:false + SERVICE_UNAVAILABLE
    if (envelope) {
      announceOutage(envelope);                        // window event 'db:unavailable'
      return Promise.reject(new AxiosError(..., 'ERR_SERVICE_UNAVAILABLE', ...));
    }
    return response;
  },
  ...
```

So a caller can never mistake an outage for a successful read, even though the
HTTP status was `200`. The rejection keeps `error.response.data` attached, so an
existing `catch` block still sees the body.

`announceOutage` fires a window event carrying the retry hint
(`axiosInstance.ts:54-62`):

```ts
window.dispatchEvent(
  new CustomEvent('db:unavailable', { detail: { retryAfter: envelope.retryAfter } }),
);
```

`AuthProvider` listens for it (`AuthContext.tsx:216-225`), records
`retryAfter × 1000` as a **floor** for its backoff, and flips `dbDown`:

```ts
const onDbUnavailable = (event: Event) => {
  const seconds = Number((event as CustomEvent<{ retryAfter?: unknown }>).detail?.retryAfter);
  if (Number.isFinite(seconds) && seconds > 0) retryFloor.current = seconds * 1000;
  setDbDown(true);
};
```

And then the important line (`AuthContext.tsx:237-240`):

```ts
if (dbDown)
  return <DbUnavailableScreen onRetry={retryNow} retrying={retrying} />;

return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
```

**The router is replaced, not covered.** `children` never mount, so
`ProtectedRoute` cannot run and cannot redirect to `/auth`. That is what keeps a
valid session alive through an outage instead of signing the user out.

```mermaid
stateDiagram-v2
    [*] --> Loading: app mounts, GET /api/auth/session
    Loading --> Authenticated: 200 with a user
    Loading --> Anonymous: 200 with user:null
    Loading --> DbDown: envelope or 503 DB_UNAVAILABLE or 502/504

    Authenticated --> DbDown: any later call hits the envelope
    DbDown --> DbDown: poll fails (backoff 5s → 10s → 20s → 30s max)
    DbDown --> Authenticated: poll returns a user
    DbDown --> Anonymous: poll returns user:null

    Authenticated --> Anonymous: 401 on a protected route
    Anonymous --> [*]

    note right of DbDown
        Router is unmounted here.
        Session cookie is untouched.
        User sees "Database is recovering".
    end note
```

The recovery loop itself (`AuthContext.tsx:155-171`):

- re-reads `GET /api/auth/session` on a timer,
- backs off **5s → 10s → 20s → 30s**, capped at `DB_RECOVERY_POLL_MAX_MS`,
- never polls sooner than the `retryAfter` the server asked for,
- **stops polling entirely while the tab is hidden** — a hidden tab retrying only
  burns pool connections nobody is waiting for,
- resumes immediately when the tab becomes visible.

---

## 4. What each layer is responsible for

This table is the answer to "who should have caught this?" for any scenario.

| Layer | Its job | What it must never do |
| --- | --- | --- |
| **Browser** | show a truthful waiting state, keep the session | invent data, log a console error, sign the user out for a transient fault |
| **nginx** | route, rate-limit, and translate an outage once into the envelope | hide the real status from operators |
| **Service** | classify a dependency error as `503`, never as `500` or a fake success | return `200 {success:true}` when the write failed |
| **Prisma / pgx** | fail fast, with a bounded timeout | wait 60 s for a database that will not answer |
| **pgbouncer** | multiplex connections, survive a Postgres restart | pretend a connection works when the backend is gone |
| **Postgres** | store data | — |

The recurring bug in this codebase is a layer doing the **next** layer's job
badly: a service returning a plausible-looking `200` so the browser never learns
anything went wrong. That is worse than a `500`, because it cannot be detected.

---

## 5. The cast, by failure mode

Which document to read, and what it shows:

| Scenario | Document | The one-line story |
| --- | --- | --- |
| Postgres stops, pgbouncer alive | [`SCENARIO-POSTGRES-DOWN.md`](SCENARIO-POSTGRES-DOWN.md) | port open, queries fail — the outage that looks healthy |
| pgbouncer stops, Postgres alive | [`SCENARIO-PGBOUNCER-DOWN.md`](SCENARIO-PGBOUNCER-DOWN.md) | every service loses the DB at once, with a DNS-shaped error |
| user-seeder stops | [`SCENARIO-USER-SEEDER-DOWN.md`](SCENARIO-USER-SEEDER-DOWN.md) | the DB is fine, but new users have no workspace and nobody can read one |

Related material, already in the repo:

- [`../EDGE-OUTAGE-ENVELOPE.md`](../EDGE-OUTAGE-ENVELOPE.md) — why the edge
  answers `200`, and how to revert to plain `503`s.
- [`../AUTH-DB-AND-SEEDER-OUTAGES.md`](../AUTH-DB-AND-SEEDER-OUTAGES.md) — the
  full history of the auth-side fixes.
- [`../DB-OUTAGE-VERIFICATION.md`](../DB-OUTAGE-VERIFICATION.md) — the
  cross-service analysis, with measurements.
- [`../services/README-OUTAGE-ROADMAPS.md`](../services/README-OUTAGE-ROADMAPS.md)
  — what each service still needs to fix, with file and line.
