# The frontend is finished first; the backend adapts to a written contract

The chat's author writes the backend himself and asked for "the front, and I adapt the backend to
it". So the frontend is built to completion first, and everything it needs from the backend is
written down in `BACKEND-CONTRACT.md` (every route, body, response, error and live event). Until the
real backend matches, the page runs against a small dev-only fake server that answers exactly that
contract, using the REAL `chatApi.ts` / `gatewayClient.ts`. That way the real request code is
tested now, not on integration day, and the fake server doubles as a running example of what the
backend must answer.

## Considered Options

- Fake API modules behind a switch (like the old mocks): less code, but the real request code is
  never exercised until the backend is ready, so bugs surface late.
- Running only against the current backend: features it lacks stay untestable.

## Consequences

The contract, not the current backend, is the source of truth for routes. It is a **clean
redesign** (one route per action, no duplicate `/channels` aliases), chosen by the author, so his
controller changes more than a "keep what exists" contract would have required.

The contract is also **executable**: a backend conformance suite (Vitest, real HTTP + WebSocket)
and Playwright two-user flows run against whichever backend the env points to. Green against the
fake server proves the page; green against his backend proves his wiring (decisions #29-31).
