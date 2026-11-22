# UserSeeder — Postgres outage roadmap

Owner-facing checklist. Scope: what `UserSeeder` does today when Postgres (or
pgbouncer) is unreachable, what is wrong with it, and the smallest change that
fixes it. Background: `docs-guides/DB-OUTAGE-VERIFICATION.md`.

You own `services/UserSeeder/`. Nothing here requires touching another service.

**This service is in good shape.** It already classifies dependency errors and
answers `503` with a stable code, and it already survives a dead database at
boot. The items below are the remaining gaps, in priority order. Do not rewrite
what works.

---

## TL;DR

| # | Gap | Effect | Effort |
| --- | --- | --- | --- |
| 1 | No pool bounds, no connect timeout | A saturated or blackholed database holds a request until the client gives up. | small |
| 2 | No `/health` endpoint | The compose healthcheck is `pidof user-seeder`, so "healthy" means "the process exists" — true while every query fails. | small |
| 3 | `isDatabaseUnavailable` misses a few real outage shapes | Some outages still answer `500` instead of `503`. | small |

---

## What you already do right (do not change it)

1. **You classify.** `services/UserSeeder/main.go:84-94`:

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

2. **You answer `503` with a stable code.** `services/UserSeeder/main.go:96-112` returns
   `{"status":"error","code":"database_unavailable"}` with
   `503 Service Unavailable`, and keeps internals in the log.

3. **You survive a dead database at boot.** `services/UserSeeder/main.go:1342-1359` logs

   > `database ... unreachable at startup ...; requests answer 503 until it recovers`

   and continues. That is exactly the behaviour study-service and
   schedule-service are missing.

4. **You keep the DSN's password out of the log** — `logDatabaseTarget` prints
   only `user@host/path`.

This is the reference implementation for the Go side of the stack. The rest of
this document is about the three gaps left.

---

## Gap 1 — no pool bounds and no connect timeout

### Where

`services/UserSeeder/main.go:1370`

```go
dbPool, err := pgxpool.New(ctx, dsn)
```

`pgxpool.New` applies its own defaults for all of these: a small fixed pool
size, a `ConnectTimeout` measured in **minutes**, and no connection lifetime
bound. The exact numbers vary by version — the point is that none of them is a
value you chose, and the connect timeout is longer than every timeout above you
(nginx gives up at 60 s).

### What goes wrong

- **A connect timeout measured in minutes** is longer than every timeout above
  you. nginx gives up at 60 s and the gateway answers the envelope, but your
  goroutine is still holding a connection attempt. Under a blackholed database,
  attempts pile up.
- **No `MaxConnLifetime`** means a connection opened before a pgbouncer restart
  can be reused after it, and the first query on it fails with a
  `57P01`/`08P01`-shaped error. That is classified correctly as unavailable, so
  it is a `503` — but it is an avoidable one.
- **`MaxConns` is whatever the library defaults to**, not a decision anybody
  made for this service.

### Fix

Parse the config, set explicit bounds, then build the pool:

```go
cfg, err := pgxpool.ParseConfig(dsn)
if err != nil {
    log.Fatalf("SEEDER_DATABASE_URL is invalid: %v", err)
}
cfg.MaxConns = 10
cfg.MinConns = 1
cfg.MaxConnLifetime = 30 * time.Minute
cfg.MaxConnIdleTime = 5 * time.Minute
cfg.ConnConfig.ConnectTimeout = 3 * time.Second

dbPool, err := pgxpool.NewWithConfig(ctx, cfg)
if err != nil {
    log.Fatalf("Failed to create database pool: %v", err)
}
```

Keep `logDatabaseTarget` and the `ensureAudit` tolerance exactly as they are —
both are already correct.

For per-query bounds, either set a statement timeout on the pool:

```go
cfg.ConnConfig.RuntimeParams["statement_timeout"] = "5000"
```

or wrap each handler's context with a deadline. **Check which one works for
you**: pgbouncer runs `pool_mode = transaction` and lists `options` in
`ignore_startup_parameters` (`services/pgbouncer/pgbouncer.ini.tmpl:25`), so
`options=-c statement_timeout=...` does **not** get through. `RuntimeParams`
travels as a real startup parameter and does. Verify against the live pooler
before relying on it — the auth-service owner lost time to exactly this
assumption.

---

## Gap 2 — no health endpoint

### Where

`docker-compose.yml`, the `user-seeder` healthcheck:

```yaml
test: ["CMD", "pidof", "user-seeder"]
```

The comment above it explains why: the seeder serves no `/health`, so a
previous HTTP probe made the container permanently unhealthy.

### What goes wrong

`pidof` answers "is the process alive". It is `0` while the process is up and
every database query is failing. So Docker reports the seeder healthy during a
full outage, and anything that gates on `service_healthy` proceeds to call an
API that cannot answer.

### Fix

Add the endpoint, then switch the healthcheck. Keep it **liveness-only**:

```go
app.Get("/health", func(c *fiber.Ctx) error {
    return c.JSON(fiber.Map{"status": "ok"})
})
```

Do **not** make it ping the database. A healthcheck that fails when Postgres is
down makes Docker restart a container that is working correctly — the opposite
of what you want during an outage. If you want a readiness signal, expose it
separately (`/health/ready`) and do not wire it into `healthcheck:`.

Then, once the endpoint exists:

```yaml
healthcheck:
  test: ["CMD", "wget", "-qO-", "http://127.0.0.1:6969/health"]
```

Note this is a change to `docker-compose.yml`, which is shared. Coordinate it —
it is a one-line swap, but the compose file is not yours alone.

---

## Gap 3 — the classifier misses a few outage shapes

### Where

`services/UserSeeder/main.go:84-94` (quoted above).

### What goes wrong

The three checks catch the common cases. These slip through and answer `500`:

| Shape | Why it is missed | When it happens |
| --- | --- | --- |
| `pgconn.PgError` with SQLSTATE `57P01`/`57P02`/`57P03` | it is a *server* error, not a connect or network error, so none of the three checks match | Postgres shutting down, crashed, or still starting |
| `pgconn.PgError` with SQLSTATE `08P01` | pgbouncer's `server_login_retry` protocol violation | pgbouncer cannot reach Postgres |
| `context.DeadlineExceeded` **wrapped** in a `pgconn.PgError` | `errors.Is` does not unwrap a `PgError` to find it | a query that hit a deadline |
| `pgxpool` acquire timeout | surfaces as a plain error string, not a `net.Error` | pool saturated |

`pgconn.PgError` is neither a `net.Error` nor a `ConnectError`, which is why the
existing three checks do not catch it.

### Fix

Add a `PgError` check on SQLSTATE before the network check:

```go
var pgErr *pgconn.PgError
if errors.As(err, &pgErr) {
    switch pgErr.Code {
    case "57P01", "57P02", "57P03", // admin shutdown, crash shutdown, starting up
        "08001", "08003", "08006", "08P01": // connection failures
        return true
    }
}
```

Put it **before** the `net.Error` check but **after** the `apiError` check, so a
deliberate `404` is never reclassified. `errors.As` unwraps, so a `PgError`
wrapped in another error is still matched.

Add a small table test next to the existing ones covering each SQLSTATE — this
is the kind of classifier that quietly regresses.

---

## Checklist

- [ ] `pgxpool.ParseConfig` + explicit `MaxConns`, `MaxConnLifetime`,
      `MaxConnIdleTime`, `ConnectTimeout`.
- [ ] Per-query bound verified against the **real** pgbouncer, not assumed.
- [ ] `GET /health` (liveness only) added.
- [ ] Compose healthcheck switched from `pidof` to the endpoint (coordinate).
- [ ] `isDatabaseUnavailable` handles `PgError` SQLSTATEs `57P0x` and `08P0x`.
- [ ] Table test for each SQLSTATE.
- [ ] Outage still answers `503` + `code: database_unavailable`.
- [ ] Container still survives a dead database at boot (do not regress this).

---

## Related

- `docs-guides/DB-OUTAGE-VERIFICATION.md` — measurements and the auth-service
  reference implementation.
- `docs-guides/EDGE-OUTAGE-ENVELOPE.md` — what the gateway does with your status.
- `docs-guides/services/UserSeeder/README.md` and `USER_SEEDER_API.md` — your
  service's own contract.
