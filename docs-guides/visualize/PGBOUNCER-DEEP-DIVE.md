# PgBouncer: what it is, how it is configured here, and whether it could have fixed the outage

This document answers one question that the other scenario docs do not: **the
outage fixes we applied were all client-side. Could PgBouncer have fixed the
outage by itself, from its own configuration?**

The short answer is *partly — and only for the symptom that mattered least*. The
long answer is the rest of this file, because the reasoning is more useful than
the verdict.

Every claim about behaviour below is tagged either **code** (visible in the repo)
or **measured** (from a live stack, quoted with its source). Where I could not
verify something — the PgBouncer version in the image, because Docker is not
available in the environment this was written in — I say so instead of guessing.

---

## 1. What PgBouncer actually is

PgBouncer is a **connection pooler for PostgreSQL**. It is not a proxy, not a
load balancer, and not a database. It sits between a client and Postgres and
holds a set of *server* connections that many *client* connections share.

The problem it solves is arithmetic. Postgres forks one process per connection.
Each one costs roughly 5–10 MB of memory and a scheduling slot, so
`max_connections` is a hard ceiling around 100 on a modest machine. But an
application with 3 replicas × a 10-connection pool asks for 30 connections just
for itself, and there are five services. Without a pooler the arithmetic never
closes.

PgBouncer closes it by multiplexing: 200 client connections can share 20 server
connections, because at any instant most clients are thinking, not querying.

```mermaid
flowchart LR
    subgraph clients["clients — many connections"]
        C1["chat-system<br/>3 replicas"]
        C2["auth-service"]
        C3["study / schedule / settings"]
        C4["user-seeder"]
        C5["migrator job"]
    end

    subgraph pooler["pgbouncer:6432<br/>one pool per (database, role)"]
        P["max_client_conn = 1000<br/>accepts almost anything"]
    end

    subgraph server["server connections — few"]
        S["max_db_connections = 85<br/>shared by every role"]
    end

    PG[("postgres:5432<br/>max_connections = 100")]

    C1 --> P
    C2 --> P
    C3 --> P
    C4 --> P
    C5 --> P
    P --> S
    S --> PG

    style P fill:#1f6feb,color:#fff
    style S fill:#9e6a03,color:#fff
    style PG fill:#238636,color:#fff
```

**The key mental model:** PgBouncer's job is to *accept* client connections and
*queue* their queries until a server connection is free. That design decision —
generous on the client side, scarce on the server side — is exactly what made our
outage slow instead of fast. It is also, in normal operation, exactly what you
want.

### What PgBouncer is not

It does not speak HTTP. It has no idea what status code a failed query should
become. It does not know which service is more important than another. It cannot
retry a request on the client's behalf, and it cannot tell a browser anything.
Every one of those limits matters in section 6.

---

## 2. How it is wired in this stack

Every application reaches Postgres **through** PgBouncer. Nothing connects
directly except the migration job. This is a **code** fact, verifiable in
`docker-compose.yml` — every `DATABASE_URL` points at `pgbouncer:6432`:

| Client | Role | DSN pool limit | Reaches Postgres via |
| --- | --- | --- | --- |
| chat-system | `chat_user` | `connection_limit=10` × 3 replicas | pgbouncer |
| auth-service | `auth_user` | `connection_limit=10` | pgbouncer |
| study-service | `study_user` | `connection_limit=5` | pgbouncer |
| schedule-service | `schedule_user` | `connection_limit=5` | pgbouncer |
| dashboard-settings | `settings_user` | `connection_limit=5` | pgbouncer |
| user-seeder | `seeder_user` | (pgx pool default) | pgbouncer |
| migration job | `migrator` | — | **direct to postgres** |

That last row is deliberate and worth understanding: **Prisma Migrate cannot run
through a transaction-mode pooler.** Migrations hold session state (advisory
locks, `SET`, DDL in a transaction) that transaction pooling is allowed to move
to a different server connection mid-session. So the migrator bypasses the pooler
entirely.

The consequence for outages: *every* service loses the database at the same
instant when PgBouncer goes down, but only *some* lose it when Postgres goes down
in a way that the pooler can absorb. That asymmetry is the reason the two
scenarios in this folder look so different.

### Authentication without a shared secret list

PgBouncer has to authenticate clients, but it must not store every service
password. It solves this with a lookup (**code**,
`shared/database/init/20-pgbouncer.sh`):

```mermaid
sequenceDiagram
    autonumber
    participant C as auth-service
    participant P as pgbouncer
    participant PG as postgres

    C->>P: startup packet: user=auth_user, scram-sha-256
    Note over P: userlist.txt holds only pgbouncer_auth,<br/>so pgbouncer must ask Postgres
    P->>PG: SELECT usename, passwd FROM pgbouncer.get_auth('auth_user')
    Note over PG: SECURITY DEFINER, owned by superuser,<br/>SET search_path = pg_catalog
    PG-->>P: auth_user + SCRAM verifier
    P->>P: verify the client's SCRAM proof
    P-->>C: auth ok
```

Three details are load-bearing:

- `auth_query` reads `pg_authid`, which only a superuser may read, so
  `pgbouncer.get_auth` is `SECURITY DEFINER` and owned by `POSTGRES_USER`.
- It is pinned to `search_path = pg_catalog` (**code**) so a caller cannot shadow
  `pg_authid` with a table of their own. That is the correct hardening; a
  `SECURITY DEFINER` function with a writable `search_path` is a privilege
  escalation bug.
- **The lookup itself needs Postgres.** So while Postgres is down, PgBouncer
  cannot authenticate *new* client connections. Existing ones keep working. This
  is why an outage has two phases (section 5) rather than one.

---

## 3. The configuration, line by line

Source: `services/pgbouncer/pgbouncer.ini.tmpl`. The entrypoint substitutes
`__DB_NAME__` and `__DB_HOST__` and `exec`s PgBouncer — there is no other logic
(**code**, `services/pgbouncer/entrypoint.sh`).

### 3.1 The database entry

```ini
[databases]
__DB_NAME__ = host=__DB_HOST__ port=5432 dbname=__DB_NAME__ max_db_connections=85
```

One entry, one database (`app`), one pool of 85 server connections **shared by
every role**. `max_db_connections` is a *per-database-entry* ceiling, so it
applies across all roles using `app` — not per role. This is the single most
consequential line in the file; see section 4.

### 3.2 Pooling

| Setting | Value | What it does | Verdict |
| --- | --- | --- | --- |
| `pool_mode` | `transaction` | a server connection is returned to the pool at `COMMIT`, not at disconnect | ✅ correct for a stateless API |
| `max_client_conn` | `1000` | client sockets accepted | ✅ generous, cheap |
| `default_pool_size` | `10` | pool size for any role **not** listed in `[users]` | ⚠️ see 4.2 |
| `min_pool_size` | `0` | pools start empty | ✅ fine |
| `reserve_pool_size` | `2` | extra server connections opened under pressure | ✅ fine |
| `reserve_pool_timeout` | `3` | a query waits 3 s before the reserve is used | ✅ fine |
| `max_prepared_statements` | `100` | server-side prepared statements per connection | ⚠️ needed, but see 3.5 |
| `ignore_startup_parameters` | `extra_float_digits,options,search_path` | **silently drops** these startup params | 🔴 see 3.5 |

**Why `transaction` mode is the right choice, and what it costs you.**
In transaction mode the server connection is handed back at commit. That is what
makes 200 clients fit in 20 server connections. The price is that anything
*session*-scoped breaks: prepared statements, `SET`, `LISTEN`, advisory locks,
`WITH HOLD` cursors. Prisma's `pgbouncer=true` flag exists precisely to disable
prepared statements for this reason, and the migration job bypasses the pooler
for the same reason.

### 3.3 Timeouts — the ladder that decides your outage

| Setting | Value | Covers | Fires during our outage? |
| --- | --- | --- | --- |
| `server_connect_timeout` | `15 s` | opening a TCP connection to Postgres | no — connect succeeds, then login fails |
| `server_login_retry` | `3 s` | delay before retrying a failed backend login | yes — this produces mode 2 |
| `query_wait_timeout` | `120 s` | **queueing** time: how long a query waits for a free server connection | **no — 120 > nginx's 60** |
| `client_login_timeout` | `60 s` | a client that connects but never authenticates | no |

`query_wait_timeout = 120` is the setting people assume protects them and it is
the one that never fires. It loses the race to nginx's `proxy_read_timeout 60s`
every time. It also only covers the *queue*, not the query.

### 3.4 Logging

`log_connections = 1`, `log_disconnections = 1`, `log_pooler_errors = 1`,
`stats_period = 10`. Useful in normal operation; during an outage with a client
retrying every 2 seconds this writes two lines per attempt to `docker logs`. It
is not a bug, but it is why an outage's log is unreadable exactly when you need
it. `stats_period` feeds `SHOW STATS`.

### 3.5 The dangerous line: `ignore_startup_parameters`

```ini
ignore_startup_parameters = extra_float_digits,options,search_path
```

This is a list of startup-packet parameters that PgBouncer will **accept and
discard without an error**. Two of them matter enormously.

**`options` — this silently disables a safety limit.** A client can ask for
`options='-c statement_timeout=5000'`. PgBouncer accepts the connection, drops
the parameter, and the server never hears about it. Measured against this exact
pooler (**measured**, `docs-guides/DEGRADATION-WHEN-POSTGRES-IS-DOWN.md`):

```
statement_timeout as a pool option   -> "unsupported startup parameter: statement_timeout"
options: '-c statement_timeout=5000' -> accepted, but SHOW statement_timeout returns 0
```

That second line is the landmine. It *looks* like it worked. Anyone on the team
who tries to bound a query with `statement_timeout` through the connection string
gets a false sense of safety and no error message. This is the most dangerous
setting in the file, and it is not a misconfiguration — it is inherent to
transaction pooling, where a session-level `SET` would leak into the next
client's session.

**`search_path` — this one is correct, but only by coupling.** Prisma sends
`schema=auth` as a startup parameter. PgBouncer drops it. The queries still land
in the right schema because `ALTER ROLE auth_user SET search_path TO auth, public`
(**code**, `shared/database/init/10-roles.sh:13`) sets it on the *role*, which
Postgres applies at login. So the design works — but it works because two
settings in two different files agree. If someone removed the `ALTER ROLE`, the
`schema=` parameter would stop having any effect, and every query would silently
run against `public`. That is a coupling worth knowing about before you touch
either file.

### 3.6 Per-role pools

```ini
[users]
chat_user        = pool_size=30
fake_service_user= pool_size=10
study_user       = pool_size=10
auth_user        = pool_size=10
migrator         = pool_size=5
pgbouncer_auth   = pool_size=2
```

`pgbouncer_auth` gets 2 connections to run the `auth_query` lookup. That is
adequate but not generous: under a burst of new client connections, the auth
lookups themselves queue.

---

## 4. The connection budget — the arithmetic bug

This is the bug that has nothing to do with outages and everything to do with
them at the same time.

### 4.1 The three ceilings

```
postgres max_connections      = 100   (hard limit, the DB refuses beyond this)
pgbouncer max_db_connections  =  85   (per database entry, shared by all roles)
sum of all pool_size values   =  97   (if every role filled its pool)
```

97 > 85 > ... and 97 < 100. So the ordering is: **PgBouncer's 85 is the binding
constraint**, and the per-role pools can collectively *demand* more than it
allows.

### 4.2 The roles nobody listed

`schedule_user`, `settings_user` and `seeder_user` are **not in `[users]`**
(**code**). They therefore fall back to `default_pool_size = 10` each. So the
real total is:

```
chat 30 + fake 10 + study 10 + auth 10 + migrator 5 + pgbouncer_auth 2
     + schedule 10 + settings 10 + seeder 10
= 97
```

### 4.3 Why that is a bug for *this* architecture

`max_db_connections` is shared. There is no reservation and no fairness. So:

```mermaid
flowchart TB
    subgraph demand["what each service is allowed to ask for"]
        A["chat_user<br/>30"]
        B["auth_user<br/>10"]
        C["study 10 · schedule 10<br/>settings 10 · seeder 10"]
        D["fake 10 · migrator 5<br/>pgbouncer_auth 2"]
    end

    CAP{{"shared ceiling<br/>max_db_connections = 85"}}

    A --> CAP
    B --> CAP
    C --> CAP
    D --> CAP

    CAP -->|"first come,<br/>first served"| PG[("postgres<br/>max_connections = 100")]

    style CAP fill:#9e6a03,color:#fff
    style A fill:#a40e26,color:#fff
```

If chat-system has a slow-query incident and fills its 30, and the others fill
theirs, the 85 is exhausted. The **next** service to ask is refused — even though
it has done nothing wrong and its own pool is empty. One service's bad day
becomes everyone's outage.

This is the same failure shape as the auth-service pool exhaustion (5 slots
filled by hung requests), one level down: **a shared, unreserved pool converts
one slow consumer into a global outage.** PgBouncer is a shared choke point, so
this is structural, not a mistake anyone made.

### 4.4 The fix

Make the sum fit, and give the noisy neighbour a ceiling that cannot starve the
others. Since `max_db_connections` is global, the only per-service lever is
`pool_size`:

```ini
[databases]
app = host=postgres port=5432 dbname=app max_db_connections=85

[users]
chat_user         = pool_size=20
auth_user         = pool_size=10
study_user        = pool_size=8
schedule_user     = pool_size=8
settings_user     = pool_size=8
fake_service_user = pool_size=5
seeder_user       = pool_size=5
migrator          = pool_size=5
pgbouncer_auth    = pool_size=2
;                   total = 71, leaving 14 of headroom under 85
```

Now the sum (71) is *below* the shared ceiling, so no role can be starved by
another's pool filling up. Chat drops from 30 to 20 — which is still 20 server
connections for 3 replicas × 10 client connections, comfortably multiplexed.

Note this is a **capacity** fix, not an outage fix. It does not shorten a single
timeout. It prevents one service from taking the database down for the others,
which is a different (and arguably worse) failure than the one we debugged.

---

## 5. What actually happens when Postgres dies

This is where the config's timeout values decide the user's experience. The two
modes are both **measured** (`docs-guides/DEGRADATION-WHEN-POSTGRES-IS-DOWN.md`).

```mermaid
sequenceDiagram
    autonumber
    participant B as Browser
    participant N as nginx
    participant A as auth-service
    participant P as pgbouncer
    participant PG as postgres

    Note over PG: docker compose stop postgres
    B->>N: GET /api/auth/session
    N->>A: proxy_pass (proxy_read_timeout 60s)

    rect rgba(31,111,235,0.10)
    Note over A,P: MODE 1 — the first phase: pgbouncer still accepts
    A->>A: Redis miss → needs the DB
    A->>P: TCP connect
    P-->>A: accepted (server conn is free, or queued)
    A->>P: SELECT ... FROM auth."Session"
    Note over P: query sits in the queue.<br/>query_wait_timeout = 120s — longer than nginx's 60
    Note over A: query_timeout was unset ⇒ waits forever
    N-->>B: 504 after 60.03 s (measured)
    Note over A: not cancelled — still holds 1 of 5 pool slots
    end

    rect rgba(164,14,38,0.10)
    Note over P,PG: MODE 2 — after server_login_retry gives up
    P--xPG: login retry fails
    A->>P: next query
    P-->>A: 08P01 "server login has been failing"
    A-->>N: 500 (before Fix 2) / 503 (after)
    N-->>B: envelope, in ~0.010 s (measured)
    end
```

Both modes are wrong, in opposite directions:

| | Mode 1: queueing | Mode 2: fast-failing |
| --- | --- | --- |
| PgBouncer's state | backend believed alive, query queued | backend login marked failed |
| Who gives up | **nginx**, at 60 s | **PgBouncer**, immediately |
| Client pool slot | held for 60 s → exhaustion | released in ~10 ms |
| User sees | `504` after 60 s | envelope in 0.01 s |

And the cascade that makes mode 1 an outage rather than a slowdown: five
requests on the slow path fill auth-service's five pool slots, after which even
users whose session *is* cached in Redis fail — not because their data is gone,
but because there is no connection left to check it with.

---

## 6. The central question: could PgBouncer alone have fixed this?

Now the actual question. Let me map every fix we applied to whether PgBouncer
could have delivered it.

| Fix we applied | Where it lives | Could PgBouncer have done it? |
| --- | --- | --- |
| `connectionTimeoutMillis: 3000` | auth-service | **No** — client pool wait, invisible to the pooler |
| `query_timeout: 5000` | auth-service | **No** — in-flight query, past the queue |
| `query_wait_timeout` effectively unbounded (120 s) | pgbouncer | **Yes** — this one *is* PgBouncer's |
| Map DB errors to `503` + `retryAfter` | auth-service + nginx | **No** — PgBouncer does not speak HTTP |
| Health endpoint touching a dependency | auth-service | **No** — but see the probe idea below |
| Seed worker backoff | auth-service | **No** — client retry policy |
| Don't crash-loop without a DB | auth-service | **No** — process lifecycle |
| Stop `200 {"success":true}` on failed writes | dashboard-settings | **No** — that is a lie, not a timeout |

So: **PgBouncer could have addressed exactly one of eight, and it is the one that
would have helped most with the 60-second hang.** That is a real finding, not a
dismissal. Let me argue it properly, because the honest answer is more
interesting than "no".

### 6.1 What PgBouncer *could* have done

Lower `query_wait_timeout`. If it were `5` instead of `120`:

- In mode 1, a query queued behind a dead backend would be abandoned after 5 s
  with an error, instead of sitting until nginx killed the request at 60 s.
- The client's `await` would return in 5 s, so the pool slot would be released
  in 5 s, so **the exhaustion cascade would not happen**.
- The user would see one consistent error shape instead of a 60 s hang followed
  by a flood of fast 500s.

That is genuinely most of the *user-visible* outage. If you only had one knob and
had to pick, this is a defensible one.

### 6.2 Why it still would not have been enough

Four reasons, in increasing order of importance.

**1. `query_wait_timeout` only covers the queue, not the query.** Once PgBouncer
has assigned a server connection and forwarded the query, this timeout no longer
applies. A backend that accepts the query and then hangs (lock contention, a
`VACUUM FULL`, a pathological plan) is invisible to it. `query_timeout` is the
only thing that bounds that, and it is enforced by the driver, client-side. So
PgBouncer can bound *waiting*, never *working*.

**2. It is a shared knob, and the services are not alike.** `query_wait_timeout`
is global. Tuning it for auth-service's 5-second interactive SLA would impose the
same 5-second ceiling on chat-system's heavier queries and on the seeder's batch
work. You would be fixing auth by making chat flakier. Per-service timeouts must
live per-service — which is exactly why the fix belongs in `prisma.service.ts`
and not in `pgbouncer.ini.tmpl`.

**3. It cannot produce the right HTTP answer.** The browser needs
`{"ok":false,"error":"SERVICE_UNAVAILABLE","retryAfter":5}` so the SPA knows to
poll rather than sign the user out. PgBouncer emits a Postgres error. Turning
that into an HTTP envelope requires a service that speaks HTTP, plus the edge
mapping in `api-locations.conf`. No pooler can do it.

**4. It cannot fix a lie.** `dashboard-settings` returns
`200 {"success":true,"message":"Settings saved locally"}` on a failed write
(**code**, `services/dashboard-settings/src/settings/settings.service.ts:210-215`).
The edge envelope can translate a `5xx`. It cannot touch a `200`. So this bug is
invisible to every layer between the service and the user, PgBouncer included.
Only the service can stop lying.

### 6.3 The one thing PgBouncer knows that the health check does not

A genuinely good idea that came out of this analysis: PgBouncer *does* know
whether the backend is reachable. `SHOW DATABASES` reports per-database
`status`, and a client with `stats_users` rights can read it (**code**,
`stats_users = pgbouncer_auth`).

So `/api/health/ready` could ask the pooler instead of guessing. That is a better
probe than "run a `SELECT 1` and hope", because it distinguishes "the pooler is
up but Postgres is not" from "the pooler is down" — two states that need
different responses. It is not a fix for the outage, but it is a fix for the
*blindness* during the outage, which is what let the container report `healthy`
for the whole incident.

### 6.4 The verdict

> **PgBouncer alone could have shortened the hang from 60 s to a few seconds, and
> would have prevented the pool-exhaustion cascade — for the queueing case only.
> It could not have produced correct HTTP semantics, could not have bounded an
> in-flight query, could not have fixed the service that reports success on
> failure, and could not have stopped the boot crash-loop or the log flood.**

The fixes were client-side because the bugs were client-side: a service that had
no opinion about how long to wait, and a service that answered the wrong status.
PgBouncer was doing its job correctly the whole time. Its `query_wait_timeout`
was set too high to be useful, which is a fair criticism of the config — but
tuning it would have *masked* the client bug, not fixed it. **A timeout at the
shared layer is a safety net; a timeout at the call site is a design.**

---

## 7. Bugs found, ranked by how much they matter

| # | Finding | Severity | Fix |
| --- | --- | --- | --- |
| 1 | `query_wait_timeout = 120` is longer than nginx's 60 s, so the pooler's only queue bound never fires | 🔴 high | see 6.1, but prefer per-service timeouts |
| 2 | Pool budget overshoots: 97 demanded vs 85 allowed, shared with no reservation → one service can starve all | 🔴 high | section 4.4 |
| 3 | `ignore_startup_parameters` includes `options`, so `statement_timeout` is silently discarded | 🔴 high (trap) | document it; use `query_timeout` client-side |
| 4 | `schedule_user`, `settings_user`, `seeder_user` absent from `[users]` → silent `default_pool_size=10` | 🟠 medium | list them explicitly |
| 5 | No `admin_users`, so `RELOAD` / `PAUSE` / `RESUME` are unavailable — you can look during an incident but not act | 🟠 medium | add an admin role |
| 6 | `log_connections`/`log_disconnections` flood `docker logs` during an outage | 🟡 low | leave on; know it |
| 7 | `pgbouncer_auth` pool of 2 can bottleneck a burst of new logins | 🟡 low | raise to 4 |
| 8 | `search_path` correctness depends on `ALTER ROLE`, not on the DSN | 🟡 low (fragile) | comment the coupling in both files |

Finding 3 deserves emphasis because it is not a misconfiguration — it is
inherent, and it produces *silent* failure. Anyone who tries to bound a query
with `statement_timeout` through this pooler will believe it worked.

---

## 8. Operating it — the commands you will actually need

All of these assume the compose network. `psql` is present in the image because
the Dockerfile installs `postgresql16-client` (**code**).

```bash
# who am I, and did the role's search_path apply?
docker compose exec -T pgbouncer sh -c \
  'psql -h 127.0.0.1 -p 6432 -U auth_user app -c "select current_user, current_schema()"'

# pool occupancy — the single most useful view during an outage.
# cl_active = clients doing work, sv_active = server conns in use,
# sv_idle = free server conns, maxwait = oldest queued query in seconds
docker compose exec -T pgbouncer sh -c \
  'psql -h 127.0.0.1 -p 6432 -U pgbouncer_auth pgbouncer -c "SHOW POOLS"'

# is the backend reachable, per the pooler's own view?
docker compose exec -T pgbouncer sh -c \
  'psql -h 127.0.0.1 -p 6432 -U pgbouncer_auth pgbouncer -c "SHOW DATABASES"'

# throughput and error counters
docker compose exec -T pgbouncer sh -c \
  'psql -h 127.0.0.1 -p 6432 -U pgbouncer_auth pgbouncer -c "SHOW STATS"'
```

`SHOW POOLS` is the one to reach for first. If `maxwait` is climbing while
`sv_idle` is 0, you are queue-bound — the case `query_wait_timeout` governs. If
`sv_idle` is 0 and `maxwait` is 0 but clients are erroring, you are in mode 2 and
the backend login is failing.

Because there is no `admin_users` (**code**), `RELOAD` is unavailable and a config
change means restarting the container:

```bash
docker compose restart pgbouncer     # drops all server connections
```

That restart is itself an outage for every service — every client's pooled
connection dies with `57P01` and each service answers one 503 before recovering
(see `SCENARIO-PGBOUNCER-DOWN.md`, section 7.1). Plan config changes accordingly.

---

## 9. The knowledge checklist

If you are going to own this service, these are the things that actually matter.

**Concepts**
- Transaction pooling returns the server connection at `COMMIT`. Anything
  session-scoped (prepared statements, `SET`, `LISTEN`, advisory locks,
  `WITH HOLD`) breaks. That is why `pgbouncer=true` exists and why the migrator
  bypasses the pooler.
- `max_client_conn` is generous, `max_db_connections` is scarce. The design is
  "accept everything, queue the rest". A pooler is a queue, and every queue has a
  worst case.
- `query_wait_timeout` bounds *queueing*, not *executing*. It cannot see an
  in-flight query.

**Traps**
- `ignore_startup_parameters` silently discards. It never errors. If a setting
  appears not to apply, check this list first.
- `statement_timeout` through the connection string does not work here. Use the
  driver's `query_timeout`.
- The pooler is shared, so a per-service timeout tuned here is imposed on every
  service.

**This repo specifically**
- All services use `pgbouncer:6432`; only the migrator is direct.
- `search_path` comes from `ALTER ROLE`, not from the DSN, because PgBouncer
  drops the `search_path` startup parameter.
- `pgbouncer_auth` authenticates via a `SECURITY DEFINER` function pinned to
  `pg_catalog`, and that lookup needs Postgres — so new connections fail while
  Postgres is down, even though existing ones keep working.
- The budget is 97 demanded / 85 allowed / 100 hard. It does not close.

**What PgBouncer is not responsible for**
HTTP status codes, retry semantics, health-check honesty, client pool sizing, or
whether a service reports success on failure. Those live in the services, and
that is why the outage fixes were client-side.

---

## See also

- [`SCENARIO-PGBOUNCER-DOWN.md`](SCENARIO-PGBOUNCER-DOWN.md) — what the user sees
  when this container stops.
- [`SCENARIO-POSTGRES-DOWN.md`](SCENARIO-POSTGRES-DOWN.md) — the outage this
  document explains the timing of.
- [`../DEGRADATION-WHEN-POSTGRES-IS-DOWN.md`](../DEGRADATION-WHEN-POSTGRES-IS-DOWN.md)
  — the measured trace behind every number quoted here.
- [`../pgbouncer.md`](../pgbouncer.md) — the operational guide for roles, DSNs and
  migrations.
