# What happens when a service is down

Behaviour of the gateway, auth-service and the SPA when a dependency is
unreachable, after the switch from `200 + {ok:false}` to `424 Failed Dependency`.

Companion docs:

- `DECISION-424-UPSTREAM-OUTAGE.md` — why 424 and not 503, with the trade-offs.
- `EDGE-OUTAGE-ENVELOPE.md` — the envelope itself and how to change it.

---

## 1. Three different failures, three different answers

Most confusion about "the service is down" comes from treating these as one
case. They are not.

| Tier | What actually failed | Who answers | Status the client sees |
| --- | --- | --- | --- |
| **1. Transport** | the container is gone, crashed, restarting, or the port is closed | nginx | **424** (mapped from 502/504) |
| **2. Application** | the service is up but its database is unreachable | auth-service itself | **503** `{code:"DB_UNAVAILABLE"}`, which the gateway then maps to **424** |
| **3. Upstream semantics** | a service answers 424 about a dependency *of its own* | that service | **424**, passed through **untouched** |

Tier 3 is why detection can never be status-only. See §6.

---

## 2. The two status codes in play

| Code | Meaning here | Body |
| --- | --- | --- |
| **424** `Failed Dependency` | the gateway could not complete the call because a dependency was down | `{ok:false, error:"SERVICE_UNAVAILABLE", service:"<name>", retryAfter:5, message:"..."}` |
| **503** `Service Unavailable` | WebSocket handshake path, and `/api/health*` probes | plain / the auth filter's body |

424 was chosen over 503 so an outage is not counted by a 5xx dashboard and does
not make a retrying client hammer a stack that is already struggling. The cost
is one console line per failed call, which the team accepted, and the fact that
5xx dashboards no longer see outages — see §8.

---

## 3. Request flow when a backend is down

```mermaid
sequenceDiagram
    participant B as Browser (SPA)
    participant G as nginx gateway
    participant S as service (e.g. chat)
    participant D as PostgreSQL / pgbouncer

    B->>G: GET /api/chat/...
    G->>G: auth_request /_auth_session
    G->>S: proxy_pass
    alt container gone / refused / timed out
        S--xG: no answer (502 / 504)
        G->>G: error_page 502 504 =424
        G-->>B: 424 + envelope + no-store + Retry-After: 5
    else service up, database down
        S->>D: query
        D--xS: connection refused
        S-->>G: 503 {code:"DB_UNAVAILABLE"}
        G->>G: error_page 503 =424
        G-->>B: 424 + envelope (service's own body replaced)
    end
    B->>B: isOutageBody(data)? → announceOutage
    Note over B: auth → whole-app waiting screen<br/>any other service → that page's own error state
```

The important consequence: **the service's own 503 body is replaced by the
gateway's envelope.** A caller behind the gateway never sees `code:"DB_UNAVAILABLE"`.
That only reaches the SPA when it talks to auth-service directly (dev setups
with `VITE_API_URL` pointing at the service). Both discriminators are handled —
see §6.

---

## 4. What the user sees, scenario by scenario

For an **app-wide** outage the SPA reacts to the `db:unavailable` event by
rendering `DbUnavailableScreen` **in place of the whole router**
(`AuthContext.tsx`). That is deliberate: while the screen is up the router never
mounts, so `ProtectedRoute` cannot redirect to `/auth` and the session survives
the outage.

The listener only acts when the event says `appWide`, which `isAppWideOutage`
reserves for auth-service and the database behind it. Every other service is
handled by the page that needed it — see §4.3.

### 4.1 auth-service down, or its database down

The session read `/api/auth/session` fails with the envelope.

- User is **not** logged out. The session is very likely still valid.
- Full-page screen: *"Database is recovering — We can't reach the database right
  now. This page will continue on its own as soon as it is back."*
- Automatic recovery poll: 5s, 10s, 20s, then every 30s. The `retryAfter` from
  the envelope sets a floor so the poll never asks sooner than the gateway asked.
- A "Try again" button drops the backoff and retries immediately.
- Polling pauses while the tab is hidden.
- On success the screen disappears and the app continues **without a reload and
  without re-authentication**.

### 4.2 pgbouncer down but PostgreSQL up

Indistinguishable from 4.1 from the client's side: the service cannot reach its
database, answers 503, the gateway answers 424. Same screen, same recovery.

### 4.3 A non-auth service down (chat, study, schedule, settings, admin-status)

The outage is **scoped to the page that needs the service**. `announceOutage`
puts a verdict on the event (`appWide`), `AuthContext` ignores everything that is
not app-wide, and the router keeps rendering. The session is untouched and every
other feature keeps working.

- The page whose call failed shows **its own** error state. There is no shared
  "this feature is down" panel.
- `DashboardAPI.get` returns `null`, so the dashboard renders its empty state;
  `ScheduleAPI.getAll` throws `OutageError`, which the schedule page shows as a
  retryable error without logging it (§7).
- **Only axios calls and `apiFetch` calls report the envelope at all.** Callers
  that use plain `fetch` (`SettingsAPI`, `getNotes`, the roadmap and chat APIs,
  the schedule writes) receive the 424 as an ordinary non-OK response and turn it
  into their own `Error`. Nothing is announced, so for those pages "the service
  is down" and "this call failed" are the same thing.
- There is **no recovery poll**. The backoff poll in §4.1 exists only while
  `dbDown` is set, and only an app-wide outage sets it. A panel recovers when the
  user retries or navigates.
- The wording is per page, because each page writes its own message.

This used to be much worse: before `FIX-PER-SERVICE-OUTAGE-BLACKOUT.md` the event
flipped `dbDown` app-wide, so a dead chat replaced the whole SPA with the
"Database is recovering" screen and could never clear. Scoping the gate is what
fixed the blast radius. Per-page messaging is still each panel's own work.

### 4.4 The frontend itself is down

`location /` has **no** outage mapping. If the `frontend` container is down the
browser gets a plain nginx **502** error page — not the envelope, not the SPA,
and no recovery UI, because the SPA is what would render it. A reload is the only
remedy. This is intentional: there is nothing to run JavaScript in.

### 4.5 WebSocket (`/gateway`)

Keeps **503**, not 424. A browser logs a failed handshake whatever the status, so
424 would buy nothing, and 503 is the honest code for "try again later". The
client already backs off exponentially (capped at 15s). The body has the same
envelope shape, so a client reading `ok`/`error` still recognises it.

### 4.6 Health probes

`/api/health` and `/api/health/ready` bypass the outage mapping entirely and keep
their real **503**. That is the point of a health probe: it must report the true
state, not a remapped one. These are also `access_log off`.

---

## 5. Per-caller behaviour inside the SPA

| Caller | Mechanism | On outage |
| --- | --- | --- |
| axios calls (`axiosInstance`) | interceptor | rejects with `ERR_SERVICE_UNAVAILABLE`; announces, and only an auth outage reaches the app-wide gate (§4.1) |
| `AuthContext` session read | `isDbUnavailable` | keeps the user, shows the whole-app screen, polls |
| `DashboardAPI.get` | `apiFetch` | returns **`null`** (its existing contract) so the caller renders its empty state |
| `ScheduleAPI.getAll` | `apiFetch` | throws `OutageError`; the page's existing catch shows a retryable error |
| other plain `fetch` callers | none | the 424 is an ordinary non-OK response; the caller throws its own `Error`. Not announced, so no shared behaviour applies |

`apiFetch` throws `OutageError` rather than returning a fake success. It does
**not** retry: a write redirected here never reached the service, and a read is
retried when the page asks again. The automatic recovery poll exists only for the
app-wide case (§4.1).

---

## 6. How the SPA decides "this is our outage"

Body first, always. A status alone is never enough.

```ts
isOutageBody(data)      = data.ok === false && data.error === 'SERVICE_UNAVAILABLE'
isOutageResponse(s, d)  = isOutageBody(d) && (s === 424 || s === 200)
```

The `200` is accepted only so a bundle served before the gateway flips keeps
working.

Three things this protects against:

| Response | Is it our outage? | Why |
| --- | --- | --- |
| `424` + our envelope | **yes** | body and status agree |
| `424` + `{error:"REAL_UPSTREAM_424"}` | **no** | someone else's dependency answer |
| `200` + a normal payload | **no** | ordinary success |
| `503` + `{code:"DB_UNAVAILABLE"}` | **yes** | service answered directly, bypassing the gateway |

A bare `status === 424` check would misfire on the second row. That is not
hypothetical: `error_page 424` is deliberately not registered, so such a
response reaches the client unchanged.

---

## 7. Console behaviour

Two different lines can appear, from two different sources. Only one is avoidable.

**1. The browser's network log — unavoidable.**

```
GET https://localhost:8443/api/schedule 424 (Failed Dependency)
```

Chrome logs every non-2xx response and JavaScript cannot suppress it. The stack
points at the `await fetch(...)` that made the call — `apiFetch` (`outage.ts`)
for the callers that use it, the service module for the rest. It fires **once per
failed request**: nothing retries automatically except the app-wide poll (§4.1).

**2. The SPA's own `console.error` — suppressed for outages.**

A page that catches an error to show its own error state used to log it too,
producing a second, non-actionable line for a condition it was handling
correctly. Pages now route handled failures through a `logFailure` helper
(`schedulePage/schedule.tsx`) that skips the log when `isOutageError(err)` is
true, while still setting the page's error state and message.

| Response | Logged by the page? | Why |
| --- | --- | --- |
| `424` + our envelope | **no** | outage, already handled by the page |
| `424` + a foreign body | **yes** | a real error the page must surface |
| `5xx` / other failures | **yes** | a real bug |
| success | **no** | — |

**Dev-only doubling.** `<StrictMode>` (`main.tsx`) runs effects twice, so in
`vite dev` you see each line twice. Production builds do not, and the build
itself is fine either way.

**Tier 3 (real upstream 424):** treated as a normal error response — no outage
announcement, no waiting screen, and the page still logs it.

---

## 8. What operators see

A 424 is **not** a 5xx, so a 5xx-based dashboard will not show an outage. The
access log is the alerting path:

```nginx
'us=$upstream_status os=$outage_service req_id=$request_id'
```

| Log line | Reading |
| --- | --- |
| `424 us=503 os=auth` | auth answered 503 — its database is unreachable |
| `424 us=502 os=chat` | chat-service container is gone |
| `424 us=504 os=study` | study-service hung past `proxy_read_timeout` (60s default) |
| `424 us=- os=schedule` | nginx never got a status: the `auth_request` subrequest failed, so nginx synthesised the 500 that `error_page 500 =424` remapped |
| `503 us=503 os=chat` | WebSocket handshake path, still 503 |
| `404 us=- os=chat` | ordinary 404 — `us=-` here just means the request never reached an upstream |

`us=-` means **no upstream status was recorded**, so it covers both "the
`auth_request` gate failed before the proxy ran" and "the path never proxied at
all". If you need to tell those apart, add `$upstream_addr` and
`$upstream_bytes_received` to the format; a failed gate has an empty
`$upstream_addr` for the main request.

All six lines above were produced by the nginx 1.27.3 test rig, not inferred.

Alert on `status=424` or `us=502|503|504`. **Until such an alert exists, an
outage is less visible than it was under the 200 envelope.** This is the main
cost of the switch.

---

## 9. Honest limitations

1. **A per-service outage is only as good as the page that reports it.** There is
   no shared "this feature is down" message and no recovery poll for it (§4.3):
   `DashboardAPI`/`ScheduleAPI` handle the envelope, plain-`fetch` callers do not
   even recognise it, and nothing recovers on its own. That is per-panel work, not
   a gateway change.
2. **424 is a WebDAV code** (RFC 4918 §11.4) used outside WebDAV. Some HTTP
   clients and proxies have opinions about it.
3. **`Retry-After` is meaningless on a 424** — RFC 4918 defines none. The header
   is sent for curl and operator tooling only; the SPA reads `retryAfter` from the
   body. A third-party client gets no standards-based retry guidance.
4. **Frontend outages are not covered** (§4.4): plain 502, no recovery UI.
5. **The service's own 503 body is lost** behind the gateway (§3). Any future
   caller that needs `code:"DB_UNAVAILABLE"` must talk to auth-service directly.
6. **A 424 from a service about its own dependency** is invisible to the SPA as an
   outage — which is correct, but means such an error surfaces as a generic
   request failure to whoever called it.
7. **The "no console errors" goal is not fully met.** Outage logging is
   suppressed per page (`logFailure`), but the browser's own network line for a
   non-2xx cannot be removed from JavaScript (§7). `settings.tsx` and
   `navbar.tsx` still log outages through their generic catches, because their
   calls go through `SettingsAPI`, which throws a plain `Error` rather than
   `OutageError`; moving them onto `apiFetch` would let them use the same helper.

If the "no console errors" rule is ever dropped, 503 becomes strictly better on
every axis: standard semantics, defined `Retry-After`, and native 5xx visibility.
The switch back is two lines — see `EDGE-OUTAGE-ENVELOPE.md`.

---

## 10. Reproducing this locally

**Dev slice** (`docker-compose.dev.yml` — auth only, no chat/study/schedule):

```sh
make dev

# tier 2: auth-service is up, its database is not
docker compose -f docker-compose.dev.yml stop pgbouncer
curl -sk -D- https://localhost:8443/api/auth/session | head -12

# tier 1: the auth container itself is gone
docker compose -f docker-compose.dev.yml stop auth-service
curl -sk -D- https://localhost:8443/api/auth/session | head -12
```

**Full stack** (`docker-compose.yml` — all four developers' services):

```sh
make up

# tier 1 on a non-auth service
docker compose stop chat-system
curl -sk -D- https://localhost:8443/api/chat/anything | head -12

# tier 1 on auth itself
docker compose stop auth-service
curl -sk -D- https://localhost:8443/api/auth/session | head -12
```

Expect `HTTP/2 424`, `cache-control: no-store`, `retry-after: 5`, and a body
carrying `ok:false` with the right `service`. The access log gains the matching
`us=` / `os=` line.

Then reload the SPA with the container still stopped. With **auth-service** down
it lands on the waiting screen and recovers on its own once you
`docker compose start auth-service` — no reload, no re-authentication. With **any
other service** down the app loads normally and only the page that needs it shows
an error (§4.3); there is no screen to wait for.

> The dev slice has no `chat-system`, so a chat-outage test needs the full stack.
> Also note the gateway runs `NODE_ENV=production`, which makes the session
> cookie `Secure`; use `https://` (the self-signed cert needs `-k` for curl).
