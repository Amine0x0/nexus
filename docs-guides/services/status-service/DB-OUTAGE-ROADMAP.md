# status-service (admin-status) — Postgres outage roadmap

Owner-facing checklist. Scope: what status-service does today when its
dependencies are unreachable, what is wrong with it, and the smallest change
that fixes it. Background: `docs-guides/DB-OUTAGE-VERIFICATION.md`.

You own `services/status-service/`. Nothing here requires touching another
service.

---

## TL;DR

**status-service has no database of its own.** It is a Go service that proxies to
`user-seeder` and `auth-service` and TCP-dials a list of containers. So the
usual "add a Prisma filter" advice does not apply here — there is no Prisma.

The bug is different and, in an outage, more embarrassing than a `500`:

| # | Defect | Effect | Effort |
| --- | --- | --- | --- |
| 1 | The status page reports "operational" for a **saturated** database | A TCP dial to `postgres:5432` succeeds while every query fails. The admin dashboard says the database is fine during a real outage. | medium |
| 2 | `http.Client{Timeout: 5s}` covers the whole request but nothing bounds a slow body | A service that sends headers and then stalls holds the handler. | small |
| 3 | No `/health/ready` | `GET /health` answers `200` unconditionally, so the compose healthcheck cannot distinguish "up" from "can serve". | small |
| 4 | `currentUser` maps a *seeder* failure to `503` on the admin API | During a seeder outage every admin action fails with "Authentication service is unavailable", which is the wrong service. | small |

---

## Defect 1 — a TCP dial cannot detect a saturated database

### Where

`services/status-service/main.go`, the `checks` table:

```go
var checks = []serviceCheck{
    {Name: "PostgreSQL", Target: "postgres:5432", Protocol: "tcp"},
    {Name: "PgBouncer", Target: "pgbouncer:6432", Protocol: "tcp"},
    ...
}
```

and the probe in `statusHandler`:

```go
conn, err := (&net.Dialer{}).DialContext(ctx, check.Protocol, check.Target)
state := "operational"
if err != nil {
    state = "unavailable"
} else {
    _ = conn.Close()
}
```

### What goes wrong

A TCP dial proves a socket was accepted. It proves nothing about whether the
service behind it can do its job. Three cases where this page lies:

| Situation | TCP dial | Reality | Page says |
| --- | --- | --- | --- |
| Postgres up, pool exhausted, every query times out | succeeds | **down for users** | `operational` |
| pgbouncer up, Postgres down, `server_login_retry` exhausted | succeeds | **down for users** | `operational` |
| Postgres starting up (`57P03 cannot connect now`) | succeeds | **down for users** | `operational` |

The middle row is the common one in this stack: pgbouncer keeps accepting
connections and answers them with errors, so the port stays open the whole time
Postgres is unreachable.

This is precisely the bug the auth-service fixed on its own side — its old
`/api/health` "touched no dependency, so Docker reported the container healthy
while every request failed". The status page is the same mistake at a different
layer: it is the page an administrator opens *to find out whether things are
down*, and it is the page that lies.

### Fix

For services that expose a readiness endpoint, probe that instead of the port.
The gateway already publishes `/api/health/ready` for auth-service
(`services/gateway/snippets/api-locations.conf:58`), and it reports dependencies
independently:

```json
{"status":"unavailable","service":"auth","dependencies":{"database":"down","cache":"up"}}
```

So:

1. Add an `HTTP` protocol option to `serviceCheck`, and probe
   `http://auth-service:3333/api/health/ready`, reading `status` from the body
   rather than trusting the TCP port.
2. For `PostgreSQL` and `PgBouncer`, either drop the check (it is misleading) or
   replace it with a real query. The honest option is a `SELECT 1` through the
   pooler, using the same credentials the services use.
3. Ask the other service owners to add a `/health/ready` (the roadmaps in this
   directory do that), and switch their entries over as they land.

If a real query is out of scope, at minimum **rename** the check so it does not
overstate what it proves — `PostgreSQL port` rather than `PostgreSQL`, and show
it as a separate "reachability" row from "readiness". A page that says "port
open" is useful; a page that says "operational" when the database cannot answer
is worse than no page.

### Verify

The reliable reproduction is the one that matters:

```bash
# saturate the pool or stop postgres behind pgbouncer
docker compose stop postgres

# the port is still open, so today's page says operational
docker compose exec auth-service node -e "require('net').connect(6432,'pgbouncer').on('connect',()=>{console.log('port open');process.exit(0)}).on('error',e=>{console.log('port closed',e.code);process.exit(1)})"

# but a real query fails
docker compose exec auth-service node -e "fetch('http://127.0.0.1:3333/api/health/ready').then(r=>r.text()).then(console.log)"
# {"status":"unavailable","service":"auth","dependencies":{"database":"down",...}}

curl -sk https://localhost:8443/api/admin-status/status -H "Cookie: session=$TOKEN"
# today: PostgreSQL "operational"   <- the bug
# fixed: PostgreSQL "unavailable"
```

---

## Defect 2 — the total handler time is unbounded

### Where

`services/status-service/main.go:382`:

```go
client: &http.Client{Timeout: 5 * time.Second},
```

### What goes wrong

`http.Client.Timeout` covers the whole exchange, including reading the body, so
a single stalled call is bounded at 5 s. That part is fine. The problem is
**multiplication**: nothing bounds the handler as a whole, and the handlers make
several sequential calls.

`deleteUserHandler` (`main.go:262-282`) calls:

1. `currentUser` → auth-service (≤5 s), then `userRole` → user-seeder (≤5 s)
2. `userRole` again for the target user (≤5 s)
3. the delete call to the seeder (≤5 s)

That is **20 s** for one admin click, all of it with nginx waiting. Every call
uses `r.Context()` (`main.go:91`, `150`, `224`, `286`), and nothing sets a
deadline on it, so the inbound request has no upper bound of its own.

### Fix

Bound the whole handler at the router, so the total is a number you chose:

```go
handler := http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
    if r.Method == http.MethodOptions {
        w.WriteHeader(http.StatusNoContent)
        return
    }
    ctx, cancel := context.WithTimeout(r.Context(), 8*time.Second)
    defer cancel()
    mux.ServeHTTP(w, r.WithContext(ctx))
})
```

8 s leaves room for the two calls a normal admin action needs, and stays far
under nginx's `proxy_read_timeout 60s`. Once the context expires, the
`http.NewRequestWithContext` calls fail fast with `context.DeadlineExceeded` and
your existing `503` branches answer correctly — no other change needed.

Note `statusHandler` already does the right thing for its own fan-out
(`main.go:193`): each TCP probe gets a 2 s context. It is the chained
auth-then-seeder calls that are unbounded.

---

## Defect 3 — `/health` cannot distinguish up from able to serve

### Where

`services/status-service/main.go`, `main()`:

```go
mux.HandleFunc("GET /health", func(w http.ResponseWriter, _ *http.Request) {
    jsonResponse(w, http.StatusOK, map[string]string{"status": "ok"})
})
```

and the compose healthcheck, which probes exactly this.

### What goes wrong

`/health` answers `200` unconditionally. Docker therefore reports admin-status
healthy even when auth-service and the seeder are both unreachable — which is
the state in which the admin page is useless. This is the same "green while
everything fails" bug the auth-service fixed.

### Fix

Split it, as auth-service does:

- `GET /health` — liveness, unchanged. Touch nothing. The compose healthcheck
  keeps using this.
- `GET /health/ready` — readiness. Check the two dependencies it actually needs
  (auth-service `/api/health/ready`, seeder reachability) and answer `503` with
  the per-dependency detail when either is down.

Keep the compose healthcheck on **liveness**. A readiness probe in
`healthcheck:` makes Docker restart a container that is working correctly but
temporarily cannot reach a dependency.

---

## Defect 4 — a seeder outage is reported as an auth outage

### Where

`services/status-service/main.go`, `userRole`:

```go
resp, err := s.client.Do(req)
if err != nil {
    return "", http.StatusServiceUnavailable
}
```

and the caller in `currentUser`:

```go
role, status := s.userRole(r.Context(), user.UserTagID)
if status != http.StatusOK {
    jsonResponse(w, status, map[string]string{"message": "Could not verify administrator access"})
```

### What goes wrong

`userRole` calls **user-seeder**, not auth-service. When the seeder is down the
handler answers `503` with a message about verifying administrator access, and
the operator reasonably concludes auth is broken. The log shows nothing that
names the seeder.

It is not a correctness bug — `503` is the right status — but during an incident
it sends the reader to the wrong service, and this is the admin tool.

### Fix

Name the dependency in the message and log it:

```go
if err != nil {
    log.Printf("userRole: user-seeder unreachable for %s: %v", userTagID, err)
    return "", http.StatusServiceUnavailable
}
```

and at the call site distinguish the two:

```go
if status != http.StatusOK {
    jsonResponse(w, status, map[string]string{
        "message": "Could not verify administrator access: the user seeder is unavailable",
    })
    return authenticatedUser{}, false
}
```

Better still, once `/health/ready` exists, have the admin page surface the
dependency detail instead of a single message.

---

## Checklist

- [ ] The status page reports a saturated/behind-pgbouncer database as
      **unavailable**, not `operational`.
- [ ] Readiness checks replaced with real readiness probes as services add them.
- [ ] Port-only checks renamed so they do not overstate what they prove.
- [ ] Per-request deadline around the router (total bounded well under 60 s).
- [ ] `GET /health` still liveness-only; compose healthcheck unchanged.
- [ ] `GET /health/ready` added with per-dependency detail.
- [ ] A seeder failure names the seeder, in both the message and the log.

---

## Related

- `docs-guides/DB-OUTAGE-VERIFICATION.md` — measurements and the auth-service
  reference implementation.
- `docs-guides/EDGE-OUTAGE-ENVELOPE.md` — what the gateway does with your status.
- `docs-guides/services/gateway/api-gateway-nginx.md` — the routes this service
  sits behind.
