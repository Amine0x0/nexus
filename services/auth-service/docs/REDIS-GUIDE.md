# Guide — Redis in auth


## 1. What Redis is

Redis ("REmote DIctionary Server") is an **in-memory data store**. It keeps its
data in RAM instead of on disk, so reads and writes are **microseconds**, not the
milliseconds a SQL query costs. It speaks a simple protocol (key → value) and the
value can be a string, a hash, a list, a set, a sorted set, etc.

Three things it is commonly used for:

1. **Cache** — keep an expensive result (a DB query, a DNS lookup, an HTTP call)
   under a key for a short time so the next request is instant. ← *what we use it
   for here.*
2. **Sessions / tokens** — store short-lived state (login sessions, OTP codes).
3. **Pub/Sub, queues, rate-limit counters, presence** — real-time and counting
   jobs.

Mental model: **Postgres is the source of truth; Redis is a fast scratchpad in
front of it.** Anything in Redis can be lost and the app must still be correct —
it just gets slower until the cache refills. If you ever treat Redis as the only
copy of important data, you have a bug.

## 2. What you need 

Nothing to install — Redis already runs as a container.

- **Server**: the `redis` service in `docker-compose.yml` (`redis:7-alpine`),
  reachable on the internal network at `redis:6379`. Not published to the host
  (no `ports:`), so only containers can reach it.
- **Connection string**: `REDIS_URL=redis://redis:6379`
- **Client library**: **`ioredis`**
- **Module pattern**: a small `RedisService` wrapped in a `@Global()` module, so
  any provider can inject it. Auth mirrors

Check the server is up:

```bash
docker compose exec redis redis-cli ping        # -> PONG
docker compose exec redis redis-cli info server | head
```

## 3. The contract of RedisService

`redis.service.ts` exposes:

| Method | Meaning |
|---|---|
| `get(key)` | value or `null` (also `null` when Redis is down) |
| `set(key, value, ttlSeconds = 60)` | store a string with a TTL |
| `del(key)` | remove a key |
| `delByPrefix(prefix)` | remove a whole family of keys (auth addition) |
| `getJson<T>(key)` / `setJson(key, obj, ttl)` | the same, JSON-encoded |


## 4. How to use it (the cache-aside pattern)

The only safe pattern for a cache in front of a database:

```ts
const key = `thing:${id}`;

// 1. try the cache
const hit = await this.redis.getJson<Thing>(key);
if (hit) return hit;

// 2. miss -> read the source of truth
const thing = await this.prisma.thing.findUnique({ where: { id } });

// 3. fill the cache for next time (with a TTL)
if (thing) await this.redis.setJson(key, thing, 30);

return thing;
```

And on every write to that data, **delete the key** so the next read refills it:

```ts
await this.prisma.thing.update({ where: { id }, data });
await this.redis.del(key);          // invalidate, do not "update" the cache
```

Rules that keep a cache correct:

- **Always set a TTL.** A stale cache with no expiry is a data bug that shows up
  later, on someone else's machine.
- **Invalidate on write** (`del`), do not try to patch the cached value.
- **Cache only reads.** Never put a write behind the cache.
- **Key namespacing**: `auth:session:<hash>`, `auth:mx:<domain>`. A prefix makes
  it obvious what a key is and lets `delByPrefix` clear a family at once.
- **Never cache secrets or PII you would not log.** We store *hashes*, not raw
  session tokens (see §5).

## 5. What you should cache in the auth-service

| Key | Value | TTL | Invalidated by |
|---|---|---|---|
| `auth:session:<sha256(token)>` | `{sub,email,role,sessionId}` | 300 s | signout, logout, expiry, account delete |
| `auth:mx:<domain>` | MX lookup result (`ok`/`no_mail_domain`/`unknown`) | 3600 s | TTL only |
| `auth:profile:<userId>` | public profile payload | 30 s | any write to the user row (via `delByPrefix('auth:profile:')`) |

- **Session** is the hot path: every guarded request (settings, dashboard, …)
  runs `validateSession`, which otherwise hits Postgres each time. We key by the
  **hash** of the token, so the raw cookie value is never written to Redis.
- **MX** (`isDeliverableDomain`) does a **DNS** lookup on every signup. DNS is
  slow and the answer is stable for hours, so it is a perfect cache candidate.
  We cache `unknown` too, but with the same 1 h TTL, so a transient resolver blip
  cannot permanently block signups.
- **Profile** is a small payload read on every `/api/auth/verify` (the frontend
  polls it). A short 30 s TTL cuts the query load; any write that can change it
  (email change, 2FA toggle, GDPR delete) calls `invalidateProfile`.

Invalidation is intentionally broad for the profile (`delByPrefix`) because the
payload is cheap to rebuild; precise keys are more code than they are worth here.

### Why not cache other things

- **Signin password check / TOTP**: must always read the DB (fresh lockout
  counters). Never cache auth decisions.
- **Verification / GDPR tokens**: single-use and security-critical; the DB row is
  the record. Caching them would add a way to replay them.

## 6. NB

- **Redis is not a database here.** No persistence is configured (no `--appendonly`),
  which is fine for a cache. If we ever store something we must not lose (e.g.
  rate-limit state), we either configure AOF or move it to Postgres.
- **One connection per service.** `ioredis` multiplexes commands over one socket;
  do not open a client per request.

##  Useful commands

```bash
# inside the redis container
docker compose exec redis redis-cli ping
docker compose exec redis redis-cli --scan --pattern 'auth:*'     # list keys
docker compose exec redis redis-cli get 'auth:mx:gmail.com'
docker compose exec redis redis-cli ttl 'auth:mx:gmail.com'
docker compose exec redis redis-cli dbsize                        # total keys
docker compose exec redis redis-cli flushdb                       # NUKE cache (dev)
```

## 8. How to check it works


** Watch keys appear as the app is used.** Open a second terminal on
`redis-cli monitor` (every command the server runs, live), then use the app:
sign up / sign in, and hit an authenticated endpoint.

```bash
docker compose exec redis redis-cli monitor
# you should see, as you use the app:
#   "GET" "auth:profile:7"
#   "SET" "auth:profile:7" "{\"user\":...}" "EX" "30"
#   "GET" "auth:session:<64-hex>"       <- sha256 of the cookie, never the cookie
#   "SET" "auth:session:<64-hex>" ... "EX" "<remaining seconds>"
```

** Inspect the keys directly.**

```bash
docker compose exec redis redis-cli --scan --pattern 'auth:*'   #  keys
docker compose exec redis redis-cli get 'auth:mx:gmail.com'     # cached MX verdict
docker compose exec redis redis-cli ttl 'auth:mx:gmail.com'     # ~3600
docker compose exec redis redis-cli ttl 'auth:profile:7'        # <= 30
docker compose exec redis redis-cli dbsize                      # total keys
```

**5. Prove the hit actually skips the database.** With `redis-cli monitor`
open, refresh an authenticated page twice. The **second** call should show a
`GET auth:session:<hash>` that **returns a value** and is not followed by a
`SET` — a returned value means the service took the fast path and never issued
the session join. The DB query only runs on a miss (empty reply), so "GET hits,
no re-`SET`" is the proof. For a database-side cross-check, sample the sessions
table's read counter before and after a refresh — it should not move on a hit:

```bash
docker compose exec postgres psql -U "$POSTGRES_USER" -d "$POSTGRES_DB" \
  -c "select n_tup_fetched from pg_stat_user_tables where relname='sessions'"
```

**6. Prove invalidation.** Sign out, then:

```bash
docker compose exec redis redis-cli --scan --pattern 'auth:session:*'   # that key is gone
```

Toggle 2FA or change the email, then:

```bash
docker compose exec redis redis-cli --scan --pattern 'auth:profile:*'   # that user's key is gone
```

**7. Prove the service survives a Redis outage** (the whole point of the
optional design). Stop Redis and keep using the app — it should keep working,
just uncached, and the logs should show a warning, not a crash:

```bash
docker compose stop redis
docker compose logs auth-service | tail            # -> WARN Redis connection error...
# app still serves requests (slower, DB-backed)
docker compose start redis
docker compose logs auth-service | tail            # -> LOG Redis connected (auth cache)
```
