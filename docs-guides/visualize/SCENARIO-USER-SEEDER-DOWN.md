# Scenario: user-seeder goes down

**The outage where the database is fine and the app still cannot work.** Nothing
is unreachable in the network sense. Postgres answers, pgbouncer pools, auth
authenticates. What breaks is a *logical* dependency: the seeder is what turns an
auth account into a workspace that the other four services can resolve.

This is the most intricate scenario in the set, because a failure that is not an
outage — "the account exists but its projection does not" — has to be
distinguished from an outage, and both have to be distinguishable from success.

Read [`00-ARCHITECTURE-END-TO-END.md`](00-ARCHITECTURE-END-TO-END.md) first.

---

## 1. What the seeder is for

auth-service owns identity: email, password hash, role, `userTagId`. Every other
service owns its own schema and knows a user only by `userTagId`. So when a
user signs up, the seeder creates a row for them in **each** of those schemas —
that is the "projection".

```mermaid
flowchart LR
    subgraph authschema["schema: auth"]
        U[("users<br/>userTagId = @alice")]
        O[("seed_outbox<br/>event = 'created'<br/>status = pending | sent")]
    end

    W["seed worker<br/>tick 2s, batch 20"]
    S["user-seeder<br/>POST /seed?schemas=chat,study,schedule,settings"]

    subgraph others["other schemas"]
        CH[("chat.*")]
        ST[("study.*")]
        SC[("schedule.*")]
        SE[("settings.*")]
    end

    U -->|"signup writes both<br/>in one transaction"| O
    O -->|"worker drains"| W
    W -->|"HTTP POST"| S
    S --> CH & ST & SC & SE
    W -->|"marks row sent"| O

    style S fill:#1e3a8a,color:#fff
```

The outbox exists so that the write to auth and the notification to the seeder
cannot get out of step. Signup commits `users` + `seed_outbox` atomically; the
worker drains the outbox afterwards. A seeder outage therefore **cannot lose an
account** — it only delays the projection.

`services/auth-service/src/seeding/seed-events.service.ts:44-52` and
`seed-worker.service.ts` implement this.

---

## 2. The three distinct failure modes

Losing the seeder produces three different symptoms depending on who you are.
Separating them is the whole difficulty.

```mermaid
flowchart TD
    DOWN["user-seeder STOPPED"]

    DOWN --> A["A. Signup<br/>auth works, projection waits"]
    DOWN --> B["B. Sign-in<br/>blocked on purpose"]
    DOWN --> C["C. Existing session<br/>services answer 404"]

    A --> A1["201 account created<br/>outbox row = pending"]
    A --> A2["worker retries with backoff<br/>never marks failed"]
    A2 --> A3["projection appears by itself<br/>when the seeder returns"]

    B --> B1["auth-service: IDENTITY_PENDING<br/>403 + retryAfter 60"]
    B1 --> B2["SPA: 'workspace is being prepared'<br/>same waiting screen, different wording"]

    C --> C1["study/chat/settings query<br/>their own projection table"]
    C1 --> C2["row missing → 404"]
    C2 --> C3["looks like a bug to the user,<br/>not an outage — 404 is not an envelope"]

    style A1 fill:#14532d,color:#fff
    style B1 fill:#78350f,color:#fff
    style C3 fill:#7f1d1d,color:#fff
```

Case **C** is the historical bug and the reason the projection gate exists. Before
it, a user could sign in while their projection was missing, land in the app, and
every service answered `404` — a storm of "not found" for a user who had done
nothing wrong. The gate refuses the sign-in instead, with a screen that explains
itself and finishes on its own.

---

## 3. Case A — signup during the outage

```mermaid
sequenceDiagram
    autonumber
    participant B as Browser
    participant N as nginx
    participant A as auth-service
    participant P as pgbouncer
    participant DB as postgres
    participant W as seed worker
    participant S as user-seeder

    Note over S: STOPPED. auth and postgres are healthy.

    B->>N: POST /api/auth/signup {email, password, ...}
    N->>A: proxy_pass (login_zone 60r/m)
    A->>P: BEGIN … INSERT users … INSERT seed_outbox … COMMIT
    P->>DB: both rows, one transaction
    DB-->>A: ok
    Note over A: the account EXISTS now.<br/>the outbox row is durable.
    A-->>N: 201 {message: "check your inbox"}
    N-->>B: 201
    B-->>B: "Verify your email" screen

    Note over W: next tick (≤2s)
    W->>P: SELECT * FROM auth.seed_outbox WHERE status='pending'
    P-->>W: the row
    W->>S: POST /seed?schemas=chat,study,schedule,settings
    S--xW: connection refused / DNS failure
    Note over W: SeedClient.send → retryable: true<br/>seed-client.service.ts:247-250
    W->>W: row stays PENDING, backoff grows<br/>2s → 4s → ... → 5 min cap
    Note over W: NEVER marked 'failed'.<br/>a retryable error is not terminal.
```

**Signup succeeds.** That is the correct behaviour and it is worth being explicit
about: a seeder outage does not prevent account creation, because the outbox row
is written in the same transaction as the user.

The worker's backoff (`seed-worker.service.ts:11-27`):

```ts
const TICK_MS = 2_000;
const BATCH = 20;
// A retryable failure (seeder unreachable, 5xx, 429, timeout) never becomes
// terminal: the row stays pending with this capped backoff, so a projection
// that missed its window heals by itself once the seeder is back.
const SEED_BACKOFF_MAX_MS = 5 * 60_000;
```

Only a **non-retryable** `4xx` (a real contract error) marks a row `failed`. An
unreachable seeder is `retryable: true` (`seed-client.service.ts:221-224`,
`247-250`), so the row waits forever if it has to. The old behaviour — give up
after 8 attempts and mark it failed permanently — was the bug that made a
two-minute outage produce a permanently broken account.

---

## 4. Case B — sign-in during the outage

This is the interesting path, because a correct password is **not** enough.

```mermaid
sequenceDiagram
    autonumber
    participant B as Browser
    participant N as nginx
    participant A as auth-service
    participant P as pgbouncer
    participant W as seed worker
    participant S as user-seeder

    Note over S: STOPPED

    B->>N: POST /api/auth/signin {email, password}
    N->>A: proxy_pass
    A->>P: SELECT user by email
    P-->>A: user row
    A->>A: verify password hash ✓
    Note over A: password is CORRECT.<br/>now the projection gate
    A->>P: seedEvents.isProjected(userId)
    P-->>A: outbox row status = 'pending'
    Note over A: not projected → refuse the sign-in<br/>auth.service.ts:515-521
    A-->>N: 403<br/>{ok:false, error:"IDENTITY_PENDING", retryAfter:60}
    N-->>B: 403 (3xx/4xx are answers, not outages —<br/>the envelope does not touch them)
    B->>B: AuthCard sees error === 'IDENTITY_PENDING'
    B-->>B: waiting screen, variant='identity'<br/>"Your workspace is being prepared"
    loop every retryAfter (60s)
        B->>N: POST /api/auth/signin (same credentials)
        N->>A: proxy_pass
        A->>P: isProjected?
        P-->>A: still pending
        A-->>N: 403 IDENTITY_PENDING
        N-->>B: 403
    end
```

Three details make this work.

**It reuses the outage envelope's shape.** `auth.service.ts:513-521`:

```ts
// The answer reuses the edge outage envelope so the SPA needs one shape for
// "not yet, wait": { ok: false, error, retryAfter }.
if (!(await this.seedEvents.isProjected(user.userId))) {
  throw new ForbiddenException({
    ok: false,
    error: 'IDENTITY_PENDING',
    retryAfter: IDENTITY_PENDING_RETRY_S,   // 60
    message: IDENTITY_PENDING_MESSAGE,
  });
}
```

**`403` is not translated by nginx.** The envelope only touches `502/503/504`
(and per-location `500`). `401/403/404` are *answers*, not outages
(`upstream-outage.conf:23`), so this reaches the browser as a genuine `403`. That
is fine — a `403` with a JSON body does not produce a console error the way a
`503` does, and the SPA handles it explicitly.

**The SPA distinguishes it from a real failure** (`AuthCard.tsx:132-142`):

```ts
if (data?.error === 'IDENTITY_PENDING') {
  const seconds = Number(data.retryAfter);
  setPendingIdentity({ email, password, retryAfter: ... });
  setError(null);
  return;
}
```

`setError(null)` is the key line: the user did nothing wrong, so no error is
shown. The same `DbUnavailableScreen` component renders, with `variant='identity'`
and different wording ("Your workspace is being prepared" instead of "Database is
recovering").

### 4.1 Why the credentials are kept in memory

`pendingIdentity` holds the email and password so the retry can re-submit the
sign-in without asking the user again. This is a deliberate trade-off: the
alternative is a screen that says "try signing in again in a minute", which
requires the user to re-enter a password for a fault they did not cause. The
values live in component state only and are cleared as soon as the sign-in
succeeds or the user navigates away.

---

## 5. Case C — an existing session while the seeder is down

This is the case the projection gate exists to prevent, and it still bites
anyone whose session predates the outage.

```mermaid
sequenceDiagram
    autonumber
    participant B as Browser
    participant N as nginx
    participant A as auth-service
    participant ST as study-service
    participant P as pgbouncer
    participant S as user-seeder

    Note over S: STOPPED, but this user's projection<br/>already exists — created long ago

    B->>N: GET /api/auth/session
    N->>A: proxy_pass
    A->>P: session + profile
    P-->>A: ok
    A-->>B: 200 {user:{...}}
    Note over B: signed in, router mounts

    B->>N: GET /api/study/notes
    N->>A: auth_request /_auth_session
    A-->>N: 200 + X-User-Tag: @alice
    N->>ST: proxy_pass with x-user-tag
    ST->>P: SELECT ... WHERE user_tag_id = '@alice'
    P-->>ST: rows
    Note over ST: the PROJECTION still exists —<br/>the seeder being down does not delete rows
    ST-->>N: 200 notes
    N-->>B: 200
```

**Reading existing data still works.** The projection is a table, not a live
call to the seeder. Losing the seeder does not remove rows that already exist.
So a user with a complete projection notices very little: their existing data
loads, and only writes that need a *new* projection — or a read that goes through
the seeder itself — fail.

### 5.1 The paths that do call the seeder directly

Two places read from the seeder at request time rather than from a local
projection:

| Path | Calls | On failure |
| --- | --- | --- |
| `GET /api/dashboard` | `GET {seeder}/dashboard?userTagId=…` | **returns an empty dashboard** (`services/dashboard-settings/src/dashboard/dashboard.service.ts:99,103`) |
| admin status page | `GET {seeder}/users` | `503` naming the seeder |

The dashboard is the second instance of the "fabricate a success" bug:

```ts
} catch {
  return emptyDashboardPayload();
}
...
if (!response.ok) {
  return emptyDashboardPayload();
}
```

`emptyDashboardPayload()` (`services/dashboard-settings/src/dashboard/dashboard.service.ts:28-49`) returns a fully-formed
payload with `username: ''`, empty arrays and all-zero metrics. The client cannot
tell it apart from a real, empty dashboard. The user sees "you have no tasks, no
notes, no peers" when in fact the service could not ask.

```mermaid
sequenceDiagram
    autonumber
    participant B as Browser
    participant N as nginx
    participant DS as dashboard-settings
    participant S as user-seeder

    Note over S: STOPPED

    B->>N: GET /api/dashboard
    N->>DS: proxy_pass (auth_request ok)
    DS->>S: GET /dashboard?userTagId=@alice
    S--xDS: connection refused
    Note over DS: catch → emptyDashboardPayload()
    DS-->>N: 200 {profile:{username:""},<br/>schedules:[], notes:[],<br/>metrics:{all zeros}}
    N-->>B: 200 (a real body, nothing to translate)
    B-->>B: renders an empty dashboard
    Note over B: user believes they have no data
```

---

## 6. What the user sees, by case

| Case | Screen | Can they act? |
| --- | --- | --- |
| A. Signing up | "Check your inbox to verify" — signup succeeded | yes, the account exists |
| B. Signing in | "Your workspace is being prepared… this page will continue on its own" | wait, or "Try again" |
| C. Already signed in, projection complete | normal app, existing data loads | mostly, except seeder-backed reads |
| C. Already signed in, dashboard | **empty dashboard** — looks like data loss | no, and they are not told why |

Case B's screen retries on its own every 60 s (the `retryAfter` auth-service
sent), so the user does not have to do anything. The wording is deliberately
different from the database screen:

| | Database down | Identity pending |
| --- | --- | --- |
| Title | "Database is recovering" | "Your workspace is being prepared" |
| Icon | `database` | `hourglass_top` |
| Body | "We can't reach the database right now…" | "We're setting up your account in the other services…" |
| Retry | 5 → 30 s backoff | every 60 s |

Both come from the same component (`DbUnavailableScreen.tsx:42-65`), which is
why they look consistent without being identical.

---

## 7. What the logs show

```bash
# auth: the worker refusing to give up
docker compose logs -f auth-service | grep -i 'seed'
# seed worker started (tick 2000ms, retry backoff capped at 300s, no attempt ceiling)
# ... retryable failure, row stays pending

# the outbox is the source of truth — check it directly
docker compose exec pgbouncer psql "postgresql://auth_user@127.0.0.1:6432/app" \
  -c "SELECT id, user_id, event, status, attempts FROM auth.seed_outbox ORDER BY id DESC LIMIT 5;"

# a pending row with a growing attempts count and no [permanent] prefix
# is exactly the healthy state during a seeder outage
```

The `[permanent]` prefix in `lastError` is the one thing to look for
(`seed-worker.service.ts:22`). Rows carrying it were marked `failed` for a real
contract error; rows without it are transient and will be re-armed.

---

## 8. Recovery

```mermaid
sequenceDiagram
    autonumber
    participant O as Operator
    participant S as user-seeder
    participant W as seed worker
    participant P as pgbouncer
    participant B as Browser
    participant A as auth-service

    O->>S: docker compose start user-seeder
    Note over S: pings the DB at startup and logs<br/>"database pgbouncer:6432/app ready as \"seeder_user\""<br/>(a failure would log "unreachable at startup"<br/>and still serve, answering 503)
    S-->>S: listening on :6969

    Note over W: next tick within its backoff (≤5 min)
    W->>P: SELECT pending outbox rows
    P-->>W: the rows
    W->>S: POST /seed?schemas=chat,study,schedule,settings
    S-->>W: 200 {userTagId, tables:{created:N, updated:0}}
    W->>P: UPDATE seed_outbox SET status='sent'
    Note over W: projection exists now

    B->>A: next IDENTITY_PENDING retry (≤60s)
    A->>P: isProjected → true
    A-->>B: 200, signed in
    B->>B: router mounts
```

Worst case for the user is **one backoff interval** — up to 5 minutes if the
worker had already backed off to its cap — plus the 60 s sign-in retry. Nothing
needs restarting, and no data is lost: the outbox row is durable.

To force it immediately:

```bash
docker compose restart auth-service   # restarts the worker, resets the backoff
```

That is safe here (unlike restarting a service whose `$connect()` throws) because
auth-service tolerates a database that is down at boot
(`services/auth-service/src/prisma/prisma.service.ts:52-61`) — and in this scenario the database is healthy
anyway.

---

## 9. Why this scenario is different from the other two

```mermaid
flowchart LR
    subgraph infra["Postgres / pgbouncer down"]
        I1["the network path is broken"]
        I2["detected by a query"]
        I3["every request fails"]
        I4["edge envelope answers"]
        I5["one user experience:<br/>'Database is recovering'"]
    end

    subgraph logical["user-seeder down"]
        L1["the network path is FINE"]
        L2["detected only by asking the seeder"]
        L3["reads of existing data still work"]
        L4["some paths answer 403, some 404,<br/>some a fake 200"]
        L5["two user experiences,<br/>and one silent lie"]
    end

    style I4 fill:#14532d,color:#fff
    style L4 fill:#7f1d1d,color:#fff
```

The infrastructure outages are **uniform**: one broken arrow, one envelope, one
screen. The seeder outage is **not uniform**, and that is why it needed three
mechanisms (durable outbox, projection gate, dashboard) rather than one.

It is also the case where the "no fake success" rule matters most, because two of
the three mechanisms are about *not lying*: not marking a retryable row failed,
not opening the app on a missing projection, and — still unfixed — not rendering
an empty dashboard when the seeder could not be asked.

---

## 10. Summary

| Layer | Correct behaviour | What happens today |
| --- | --- | --- |
| user-seeder | serve `/seed`, `/dashboard` | stopped |
| auth signup | account + durable outbox row | ✅ correct |
| seed worker | retry forever with capped backoff | ✅ correct |
| auth sign-in | refuse until projected, `403 IDENTITY_PENDING` | ✅ correct |
| SPA (sign-in) | "workspace is being prepared", auto-retry | ✅ correct |
| study / chat / settings reads | work from the existing projection | ✅ correct |
| `GET /api/dashboard` | `503` | ❌ **`200` with an empty dashboard** |
| admin status page | name the seeder | ✅ `503`, though the message blames auth |

The single remaining lie in this scenario is the empty dashboard —
[`../services/dashboard-settings/DB-OUTAGE-ROADMAP.md`](../services/dashboard-settings/DB-OUTAGE-ROADMAP.md),
defect 2 in that document.
