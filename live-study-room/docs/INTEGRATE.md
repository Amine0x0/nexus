# How to connect the page to your backend

The page needs exactly what `BACKEND-CONTRACT.md` says. The tests tell you, section by section, where
your backend still differs. Work through this list.

## 1. Point the page and the tests at your backend

In `.env.local` (next to `package.json`):

```
VITE_API_URL=http://localhost:3000
VITE_GATEWAY_URL=ws://localhost:3001/gateway
```

In your backend's env, for **both** apps (chatsystem and gateway), allow the page's origins:

```
FRONTEND_ORIGIN=http://localhost:5180
```

(`app.enableCors` takes one origin today; to use the second-browser trick with
http://127.0.0.1:5180, pass an array: `origin: ['http://localhost:5180', 'http://127.0.0.1:5180']`.)

**Behind nginx** (page, API and gateway on one host), build the page with:

```
VITE_API_URL=
VITE_GATEWAY_URL=/gateway
```

and let nginx send `/api/` to the chatsystem app and `/gateway` to the gateway (with the
`Upgrade`/`Connection` headers a WebSocket needs). Same host means no CORS setup.

## 2. Give the tests user tags from your database

The tests sign in as real users of your DB. Read tags with `psql`:

```sql
SELECT user_id, username, user_tag_id FROM chat."user" ORDER BY user_id LIMIT 24;
```

Then, in the shell where you run the tests:

```bash
export TEST_TAG_A=<tag 1> TEST_TAG_B=<tag 2> TEST_TAG_C=<tag 3> TEST_TAG_D=<tag 4>
export TEST_CAP_TAGS=<20 more tags, comma-separated>   # only for the "20 members" test
```

Four different users are enough for everything except the cap test; without `TEST_CAP_TAGS` that test
is skipped and says why. The tests make their own collectives, rooms, friendships and messages
(names start with `T-`) and delete most of them afterwards.

## 3. Fix the contract, section by section

```bash
npm run test:contract
```

Each file is one contract section: `tests/contract/02-collectives.test.ts` = **§2 Collectives**. A red
test's name says the rule, e.g. `§4 Invite codes and the cap of 20 › the cap of 20: 19 strangers join (201) to reach 20, the next join answers 409 …`.
Open that § in `BACKEND-CONTRACT.md`, fix your backend, run again. The §14 checklist lists every change.

Run one section only: `npx vitest run --project contract tests/contract/04-invites.test.ts`.

## 4. Check the page end to end

```bash
npm run dev          # leave it running
npm run test:e2e
```

These drive two browsers at once. When they pass, the page works with your backend.

## 5. Reading a failure

- `expected 403, got 201` → your route lets someone do what the contract forbids (owner-only, friends-only…).
- `timed out waiting for MESSAGE_CREATE` → the REST call worked but no live event reached the other
  socket: check the Kafka publish and the gateway's routing (§12).
- `401` everywhere → the tags in `TEST_TAG_*` are not in your `chat."user"` table, or the header is not read.
- A missing field in a shape → `shapeMessage` / the response object lacks it (§6 lists them all).
