# Visualising an outage, end to end

Five documents that draw the whole picture: browser → nginx → service → Prisma →
pgbouncer → Postgres, and back again. Every arrow is a real call in this repo and
every payload is copied from the code.

Start with the architecture, then read the scenario you need.

| # | Document | What it answers |
| --- | --- | --- |
| 0 | [`00-ARCHITECTURE-END-TO-END.md`](00-ARCHITECTURE-END-TO-END.md) | Who talks to whom, and the one rule (the edge never sends a 5xx to the browser) that shapes every scenario. |
| 1 | [`SCENARIO-POSTGRES-DOWN.md`](SCENARIO-POSTGRES-DOWN.md) | Postgres stops, pgbouncer stays up. The outage that looks healthy, and the five different ways the services react to it. |
| 2 | [`SCENARIO-PGBOUNCER-DOWN.md`](SCENARIO-PGBOUNCER-DOWN.md) | The pooler stops. Every service loses the database at once, with a DNS-shaped error that carries no error code at all. |
| 3 | [`SCENARIO-USER-SEEDER-DOWN.md`](SCENARIO-USER-SEEDER-DOWN.md) | The database is fine. What breaks is the projection, and three different user experiences come out of it. |
| 4 | [`PGBOUNCER-DEEP-DIVE.md`](PGBOUNCER-DEEP-DIVE.md) | The pooler itself: what it is, every setting, the connection-budget bug (97 demanded vs 85 allowed), and whether it could have fixed the outage alone. |

---

## The three scenarios side by side

```mermaid
flowchart LR
    subgraph s1["1. Postgres down"]
        direction TB
        a1["port 6432 OPEN<br/>query fails 08P01"]
        a2["detected only by<br/>a real query"]
        a3["503 (auth, seeder)<br/>500 (study, sched, chat)<br/>200 fake (settings)"]
        a1 --> a2 --> a3
    end

    subgraph s2["2. pgbouncer down"]
        direction TB
        b1["port 6432 GONE<br/>DNS name removed"]
        b2["detected by DNS<br/>or a query"]
        b3["503 (auth, seeder)<br/>500 (study, sched, chat)<br/>200 fake (settings)"]
        b1 --> b2 --> b3
    end

    subgraph s3["3. user-seeder down"]
        direction TB
        c1["database FINE<br/>nothing unreachable"]
        c2["detected only by<br/>asking the seeder"]
        c3["signup: 201 ok<br/>sign-in: 403 IDENTITY_PENDING<br/>dashboard: 200 fake"]
        c1 --> c2 --> c3
    end

    style a3 fill:#78350f,color:#fff
    style b3 fill:#78350f,color:#fff
    style c3 fill:#78350f,color:#fff
```

| Question | Postgres down | pgbouncer down | user-seeder down |
| --- | --- | --- | --- |
| Is `pgbouncer:6432` open? | **yes** (it lies) | no | yes |
| Does a query work? | no | no | yes |
| Error a service sees | `08P01 server login has been failing` | `getaddrinfo ENOTFOUND pgbouncer` | `ECONNREFUSED` on the seeder |
| Carries a Prisma code? | sometimes | usually not | n/a |
| Services affected | all with a DB | all with a DB, at once | only seeder-backed paths |
| Does existing data still load? | no | no | **yes** |
| What the user sees | "Database is recovering" | "Database is recovering" | "Workspace is being prepared" / empty dashboard |
| Is the session kept? | yes | yes | n/a (no session yet) |
| Recoverable without a restart? | yes | yes | yes |

The single most useful line in that table is **"Does existing data still load?"**.
It is the fastest way to tell a seeder outage from a database outage, and they
look similar from the outside because both make the app unusable for a new user.

---

## The four rules every scenario obeys

These are worth stating once, because each scenario document then only has to say
which rule is being broken.

### Rule 1 — a dependency failure is never shaped like a success

A dead database is a `503`, never `200 {user: null}` and never
`200 {success: true}`. The client must be able to tell "try again" from "done".

Two places in this repo still break this rule and both are data-loss bugs:

- `services/dashboard-settings/src/settings/settings.service.ts:210-215` returns `success: true` on a failed write;
- `services/dashboard-settings/src/dashboard/dashboard.service.ts:99,103` returns an empty dashboard when the seeder
  cannot be asked.

### Rule 2 — bound the wait

`connectionTimeoutMillis` + `query_timeout` on the client. Without them nginx's
`proxy_read_timeout 60s` is the only limit, and the user waits a full minute
while the request holds one of five pool connections.

`query_timeout` must be **client-side**: pgbouncer runs `pool_mode = transaction`
and ignores `options` (`pgbouncer.ini.tmpl:25`), so a server-side
`statement_timeout` never gets through.

### Rule 3 — the edge translates once, and only for the browser

nginx rewrites `502/503/504` (and per-location `500`) into a `200` with an
`ok:false` body, because a browser logs every non-2xx and cannot suppress it.
The real status survives in `X-Upstream-Status` and in `us=` in the access log.

The edge **cannot** fix a `200` with a fabricated body. That is why Rule 1 is the
important one.

### Rule 4 — keep the session, replace the router

When `dbDown` is true, `AuthProvider` renders `DbUnavailableScreen` **instead of**
its children (`AuthContext.tsx:237-240`). The router never mounts, so
`ProtectedRoute` cannot redirect to `/auth`. A transient database outage is not a
reason to sign a user out.

---

## Where a request physically goes

A one-page map, repeated here so you do not have to page back:

```mermaid
flowchart TB
    B["Browser<br/>React SPA"] -->|"HTTPS :8443"| N["nginx gateway"]
    N -->|"auth_request<br/>/api/auth/verify"| A["auth-service"]
    N -->|"/api/auth/*"| A
    N -->|"/api/study/*"| ST["study-service"]
    N -->|"/api/schedule"| SC["schedule-service"]
    N -->|"/api/settings<br/>/api/dashboard"| DS["dashboard-settings"]
    N -->|"/api/* catch-all"| CH["chat_system"]
    N -->|"/api/admin-status/*"| AS["admin-status"]

    A --> P["pgbouncer :6432"]
    ST --> P
    SC --> P
    DS --> P
    CH --> P
    SE["user-seeder"] --> P
    P --> DB[("postgres :5432")]

    A -->|"session cache"| R["redis"]
    A -->|"POST /seed"| SE
    DS -->|"GET /dashboard"| SE
    AS -->|"GET /users"| SE

    style P fill:#1e3a8a,color:#fff
    style DB fill:#14532d,color:#fff
```

Two facts about that map that drive every scenario:

1. **Nobody connects to Postgres directly.** All six services go through
   pgbouncer, so pgbouncer is a single point of failure for the whole stack.
2. **The seeder is on the request path for two things** — `POST /seed` (the
   outbox worker) and `GET /dashboard` (the dashboard read). Everything else
   reads its own projection table.

---

## How to read a scenario document

Each one has the same shape, so you can jump to the part you need:

1. **What actually happens** — one paragraph and a diagram.
2. **The reproduction** — the exact `docker compose stop …` and how to confirm
   the shape of the failure.
3. **Full request trace** — a sequence diagram with real payloads.
4. **What each service does** — the divergence, side by side.
5. **What the user sees** — minute by minute.
6. **What the logs show** — the commands that prove it.
7. **Timing** — why one service answers in seconds and another in 60.
8. **Recovery** — what heals itself and what needs a restart.
9. **Summary table** — correct behaviour vs. what happens today.

---

## Related material

- [`../EDGE-OUTAGE-ENVELOPE.md`](../EDGE-OUTAGE-ENVELOPE.md) — why the edge
  answers `200`, and how to revert to plain `503`s if the console rule ever
  changes.
- [`../AUTH-DB-AND-SEEDER-OUTAGES.md`](../AUTH-DB-AND-SEEDER-OUTAGES.md) — the
  history of the auth-side fixes, with the reasoning behind each decision.
- [`../DB-OUTAGE-VERIFICATION.md`](../DB-OUTAGE-VERIFICATION.md) — the
  cross-service analysis of what each service still gets wrong.
- [`../DEGRADATION-WHEN-POSTGRES-IS-DOWN.md`](../DEGRADATION-WHEN-POSTGRES-IS-DOWN.md)
  — the measured trace behind the 60 s figure: one request, step by step, from
  the browser to nginx's timeout.
- [`../services/README-OUTAGE-ROADMAPS.md`](../services/README-OUTAGE-ROADMAPS.md)
  — one document per service, naming what still needs fixing with file and line.
