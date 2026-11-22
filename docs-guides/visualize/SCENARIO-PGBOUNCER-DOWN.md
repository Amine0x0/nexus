# Scenario: pgbouncer goes down

**The outage that is easy to detect and hard to recover from cleanly.** Postgres
is fine the whole time. The pooler in front of it is gone, so every application
service loses its database at the same instant — and the error they get is not
the one you would expect.

Read [`00-ARCHITECTURE-END-TO-END.md`](00-ARCHITECTURE-END-TO-END.md) first.

---

## 1. What actually happens, in one paragraph

`pgbouncer` stops. Docker's embedded DNS removes the name `pgbouncer` from the
network, so every service that tries to connect gets a **DNS failure**, not a
connection refused. That matters: `getaddrinfo ENOTFOUND pgbouncer` carries
**no Prisma error code and no SQLSTATE at all**, so a classifier that only
matches `P1001` or `08P01` will miss it entirely and the outage escapes as a
`500`. auth-service matches the `getaddrinfo` prefix for exactly this reason.
Every service in the stack is affected simultaneously — unlike the Postgres
case, there is no "some queries still work" middle ground.

```mermaid
flowchart LR
    subgraph broken["GONE"]
        PGB["pgbouncer<br/>STOPPED<br/>DNS name removed"]
    end
    PG[("postgres<br/>healthy<br/>:5432")]
    PGB -.->|"nothing to forward"| PG

    A["auth-service"] -->|"getaddrinfo ENOTFOUND pgbouncer"| X["no code, no SQLSTATE<br/>just a message"]
    S["study-service"] --> X
    C["chat_system"] --> X
    D["dashboard-settings"] --> X
    SD["user-seeder"] --> X

    X -->|"matched on message text"| OK["auth + seeder<br/>503"]
    X -->|"no match"| BAD["study / schedule / chat<br/>500"]

    style PGB fill:#7f1d1d,color:#fff
    style PG fill:#14532d,color:#fff
    style BAD fill:#7f1d1d,color:#fff
    style OK fill:#14532d,color:#fff
```

Note what the picture does **not** show: nothing between the services and
Postgres. They have no fallback path. There is no direct connection, no second
pooler, no cached read. Losing pgbouncer loses the database for the whole stack,
which is worth knowing before you `docker compose restart` it during a demo.

---

## 2. The reproduction

```bash
docker compose stop pgbouncer
```

Check what a client actually sees — this is the whole point of the scenario:

```bash
docker compose exec auth-service node -e "
  require('net').connect(6432, 'pgbouncer')
    .on('connect', () => { console.log('connected'); process.exit(0); })
    .on('error', e => { console.log('ERR', e.code, e.message); process.exit(1); });
"
# ERR ENOTFOUND getaddrinfo ENOTFOUND pgbouncer
#   or
# ERR EAI_AGAIN getaddrinfo EAI_AGAIN pgbouncer
```

`ENOTFOUND` or `EAI_AGAIN`, never `ECONNREFUSED`. Which one you get depends on
how Docker's DNS reports the removed name at that moment — a name that is gone
gives `ENOTFOUND`, a resolver that is temporarily failing gives `EAI_AGAIN`.
**Both carry no error code and no SQLSTATE**, which is the whole point: there is
nothing for a code-matching classifier to match. Note also that the code appears
twice in the message, which is why the classifier matches the `getaddrinfo`
prefix rather than trying to extract a code.

A stopped container's DNS record is removed before its port stops answering, so
DNS is usually the first thing to fail. Compare with the Postgres scenario, where
the port stayed open and the *query* failed.

| | Postgres down | pgbouncer down |
| --- | --- | --- |
| TCP connect to `pgbouncer:6432` | **succeeds** | fails at DNS |
| Error code | `08P01` | `ENOTFOUND` / `EAI_AGAIN` |
| Prisma error class | known or unknown, depends where it failed | usually `PrismaClientInitializationError` |
| Detected by a port check | ❌ no | ✅ yes |
| Detected by a query | ✅ yes | ✅ yes |

---

## 3. Full request trace

```mermaid
sequenceDiagram
    autonumber
    participant B as Browser
    participant N as nginx
    participant A as auth-service
    participant R as redis
    participant P as pgbouncer
    participant DB as postgres

    Note over P: STOPPED. DNS name gone from nexus-net.
    Note over DB: healthy the entire time

    B->>N: GET /api/auth/session
    N->>A: proxy_pass auth_upstream
    A->>A: validateSession(token)

    alt Redis cache hit (warm session)
        A->>R: GET session cache
        R-->>A: identity
        Note over A: session resolves with NO database
    else Redis miss
        A->>P: connect
        P--xA: getaddrinfo ENOTFOUND pgbouncer
    end

    A->>P: getDataProfile() — needs the real row
    P--xA: ENOTFOUND
    Note over A: isDependencyUnavailable matches<br/>text.includes('getaddrinfo')<br/>prisma-errors.ts:135
    A-->>N: 503 Retry-After: 5<br/>{code:"DB_UNAVAILABLE"}
    N-->>B: 200 {"ok":false,...,"service":"auth","retryAfter":5}
    B->>B: dbDown = true, waiting screen

    loop backoff 5s → 30s
        B->>N: GET /api/auth/session
        N->>A: proxy_pass
        A->>P: connect
        P--xA: ENOTFOUND
        A-->>N: 503
        N-->>B: 200 envelope
    end
```

### 3.1 The `getaddrinfo` match is load-bearing

This is the single most important line in the whole scenario
(`services/auth-service/src/common/prisma-errors.ts:128-135`):

```ts
// DNS resolution of the database host failed. Docker's embedded DNS
// removes a stopped container's name from the network, so
// `docker compose stop pgbouncer` surfaces as `getaddrinfo EAI_AGAIN
// pgbouncer` — not as ECONNREFUSED, and not as a Prisma code. Matching the
// `getaddrinfo` prefix covers the whole EAI_* family (EAI_AGAIN for a
// temporary failure, EAI_NONAME when the name is gone for good). Without
// it the outage escaped as a 500 while the error still looked like a bug.
text.includes('getaddrinfo') ||
```

Without that line this scenario behaves exactly like the study-service case: a
`500`, the browser still gets the envelope thanks to nginx, but the service has
recorded a lie and the admin status page cannot tell what happened.

A classifier that only lists Prisma codes (`P1001`, `P1017`, …) misses this
entirely, because **there is no code to match**. That is the trap, and it is why
`chat_system`'s `@Catch(Prisma.PrismaClientKnownRequestError)` filter is
useless here: the exception is not that class.

### 3.2 What the seeder sees

`services/UserSeeder/main.go:84-94`:

```go
func isDatabaseUnavailable(err error) bool {
    if errors.Is(err, context.Canceled) || errors.Is(err, context.DeadlineExceeded) {
        return true
    }
    var connectError *pgconn.ConnectError
    if errors.As(err, &connectError) {
        return true
    }
    var networkError net.Error
    return errors.As(err, &networkError)
}
```

`ENOTFOUND` satisfies `net.Error`, so the seeder classifies this correctly and
answers `503 {"code":"database_unavailable"}`. This is the one Go service that
gets it right for free, because Go's DNS errors implement `net.Error` — a
property the TypeScript side has to fake by matching a string.

---

## 4. The blast radius is the whole stack at once

Unlike a Postgres restart, there is no partial degradation. Every service's
connection pool is dead simultaneously.

```mermaid
flowchart TB
    subgraph unaffected["Still working"]
        REDIS["redis"]
        FRONT["frontend static assets"]
        MAIL["mailpit"]
        HEALTH1["GET /api/health<br/>(touches nothing)"]
    end

    subgraph degraded["503 or 500 immediately"]
        AUTH2["auth: signin, signup, session<br/>ANY query"]
        STUDY2["study: every endpoint"]
        SCHED2["schedule: every endpoint"]
        SET2["settings: every endpoint"]
        CHAT2["chat: every endpoint"]
        SEED2["seeder: /seed /user /dashboard"]
    end

    subgraph partial["Degraded, not dead"]
        VERIFY["GET /api/auth/verify<br/>200 IF the session is in Redis<br/>503 otherwise"]
        READY["GET /api/health/ready<br/>503 (SELECT 1 fails)"]
    end

    style unaffected fill:#14532d,color:#fff
    style degraded fill:#7f1d1d,color:#fff
    style partial fill:#78350f,color:#fff
```

Two consequences worth calling out:

1. **Sign-in fails, but an existing session may still resolve.** `verify` reads
   the session cache first. A user with a warm session can still be
   *authenticated* while every page behind that gate fails to load its data.
   From the user's side this looks like "I'm logged in but nothing works", which
   is confusing — the waiting screen fixes it by replacing the router as soon as
   any call returns the envelope.

2. **`GET /api/health` still answers `200`.** It is liveness only, by design. If
   you are debugging and check that endpoint, it will tell you the service is
   fine. Use `/api/health/ready` instead, or check `us=` in the access log.

---

## 5. What the user sees

Nearly identical to the Postgres scenario, which is the point of the edge
envelope: **one shape for every outage.**

| | Postgres down | pgbouncer down |
| --- | --- | --- |
| Screen | "Database is recovering" | "Database is recovering" |
| Session kept | ✅ | ✅ |
| Retry cadence | 5→30 s | 5→30 s |
| Console errors | none (the envelope is a 200) | none |
| Envelope `service` field | varies by route | varies by route |

The user cannot tell the two apart, and does not need to. Only the operator can,
via the error text and the access log.

---

## 6. What the logs show

```bash
# the pgbouncer container itself
docker compose logs pgbouncer | tail
# (nothing new — it is stopped; that absence is the signal)

# every service logging a DNS failure
docker compose logs auth-service | grep -i getaddrinfo | head -3
# Database unavailable, answering 503

docker compose logs user-seeder | grep -i 'pgbouncer\|database' | head -3

# the real status, despite the 200 the browser got
docker compose logs gateway | grep 'us=503' | head
```

---

## 7. Recovery, and the one trap

```mermaid
sequenceDiagram
    autonumber
    participant O as Operator
    participant P as pgbouncer
    participant DB as postgres
    participant A as auth-service
    participant B as Browser

    O->>P: docker compose start pgbouncer
    P->>P: reads pgbouncer.ini, auth_query against postgres
    P->>DB: authenticate as pgbouncer_auth
    DB-->>P: ok
    Note over P: listening on 6432 again,<br/>DNS name restored by Docker

    Note over A: existing pool connections are dead.<br/>The next query opens a new one.

    B->>A: next recovery poll (≤30s)
    A->>P: connect (DNS now resolves)
    P-->>A: rows
    A-->>B: 200 {user:{...}}
    B->>B: router mounts, still signed in
```

**On start order.** pgbouncer does **not** contact Postgres at startup. The
entrypoint (`services/pgbouncer/entrypoint.sh`) only validates two environment
variables, writes `userlist.txt` and renders the ini from the template, then
`exec pgbouncer`. There is no connectivity check. So pgbouncer will start and
listen even with Postgres down, and serve `server login has been failing` to
every client until the backend returns.

The `depends_on` in compose only gates *initial* bring-up, so it does not
protect a later `docker compose start pgbouncer` either way. Bringing Postgres up
first is still the better order — it shortens the window in which pgbouncer
accepts connections it cannot serve — but it is not required, and getting the
order wrong does not crash-loop anything:

```bash
docker compose stop pgbouncer postgres     # both down
docker compose start postgres              # then this
docker compose start pgbouncer             # then this — either order works
```

The one thing that *will* fail pgbouncer at startup is a missing
`PGBOUNCER_AUTH_PASSWORD` or `DB_NAME`: the entrypoint uses
`: "${VAR:?missing}"`, which aborts with a non-zero exit, and
`restart: unless-stopped` will then retry it forever. If pgbouncer is
restart-looping after you touched `.env`, check those two variables first.

### 7.1 Stale connections after a pgbouncer restart

A service that was running throughout holds connections that pgbouncer no longer
knows about. The first query on each of them fails with `57P01` /
`Connection terminated` and is classified as unavailable — so the user sees one
extra `503` and the next poll succeeds. That is self-healing and not urgent, but
it is avoidable: `pg-pool` supports `maxLifetimeSeconds` (default `0` = never
expire, which is what auth-service currently gets), so setting it to ~1800
bounds how long a connection can outlive a pooler restart:

```ts
max: 5,
connectionTimeoutMillis: 3_000,
query_timeout: 5_000,
maxLifetimeSeconds: 1_800,   // pg-pool: retire a connection after 30 min
```

`maxUses` (default `Infinity`) is the other half of the same idea. Neither is set
today anywhere in the repo.

---

## 8. Summary

| Layer | Correct behaviour | What happens today |
| --- | --- | --- |
| pgbouncer | — | stopped; DNS name removed |
| Postgres | keep serving | ✅ healthy, but unreachable |
| auth-service | classify `getaddrinfo`, `503` | ✅ correct |
| user-seeder | classify `net.Error`, `503` | ✅ correct |
| study / schedule / chat | `503` | ❌ `500` (no filter, or wrong `@Catch`) |
| dashboard-settings | `503` | ❌ **`200 success:true`** |
| nginx | envelope for the browser | ✅ correct |
| `GET /api/health` | answer 200 (liveness) | ✅ correct, and misleading if you expect more |
| `GET /api/health/ready` | answer 503 | ✅ correct |
| SPA | waiting screen, keep session | ✅ correct |

The difference from the Postgres scenario is not the user experience — it is the
**detection story**. A port check notices this outage and does not notice the
other one, which is why "is pgbouncer up?" is not a useful question to ask during
an incident. Ask "does a query work?".
