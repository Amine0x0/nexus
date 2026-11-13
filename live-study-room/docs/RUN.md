# How to run it

You need Node 22 or newer.

```bash
npm install
npx playwright install chromium   # once, for the browser tests
```

## The page against the fake server

The fake server is a small backend in one file (`fake-server/server.js`). It keeps everything in
memory and answers exactly `BACKEND-CONTRACT.md`.

```bash
npm run fake     # REST http://localhost:3000/api, gateway ws://localhost:3001/gateway
npm run dev      # the page on http://localhost:5180
```

`npm run fake` prints four users and their **user tags**. Open the page, paste a tag in the sign-in
form, and you are that user. (The team's login will later put the tag in
`localStorage['chatsystem.user-tag-id']` and the form is skipped.)

**Two users at once:** open http://localhost:5180 as one user and http://127.0.0.1:5180 as another.
They are different origins, so each keeps its own tag. Sara (`0101…`) and Omar (`0202…`) are friends
and share two collectives.

Other ports: `FAKE_API_PORT=3100 FAKE_GATEWAY_PORT=3101 npm run fake`, and point the page at them in
`.env.local`:

```
VITE_API_URL=http://localhost:3100
VITE_GATEWAY_URL=ws://localhost:3101/gateway
```

## The tests

| Command | What it checks | Needs |
|---|---|---|
| `npm test` | `chatApi.ts` and `gatewayClient.ts` send exactly what the contract says | nothing |
| `npm run test:contract` | the backend answers the contract: every route, error, shape and live event | a backend running |
| `npm run test:e2e` | two browsers use the page together: messages, edits, typing, friends, collectives… | a backend + `npm run dev` |

All three read the same `VITE_API_URL` / `VITE_GATEWAY_URL` as the page (from `.env.local` or the
shell). With the fake server nothing else is needed. For your own backend, see `docs/INTEGRATE.md`.
