# Chat frontend MVP — decisions (planning session, 31/10/2026)

Decided by the chat's author, one question at a time. Terms are defined in `CONTEXT.md`; the
lasting ones also have an ADR in `docs/adr/`. Code references are to his repo
`HJB-2000/chatsystem` at `dac28d0d` (28/10/2026).

## Who does what

| # | Decision | Why / evidence |
|---|---|---|
| 1 | He owns the chat system, front end and back end, with his own DB schema (`chat`) holding users and profiles. | His answer. `prisma/schema.prisma:10` (`schemas = ["chat"]`). |
| 2 | Login is the team's: the auth service writes each user's `userTagId` into the chat schema (shared Postgres, `migrator` role); the chat backend reads with the read-only `chat_user` role. | His answer; `apps/gateway/src/app/session-loader.service.ts:13`. ADR 0002. |
| 3 | He writes all backend changes himself. We deliver a finished frontend + a contract; he adapts his backend to it. | His answer. ADR 0001. |
| 4 | Where the page finally lives is decided by the team's frontend owner. It is built standalone and kept pluggable. | His answer. |

## Frontend shape

| # | Decision | Why / evidence |
|---|---|---|
| 5 | The three mocks are replaced by his real `chatApi.ts`, `gatewayClient.ts`, `types.ts` (TypeScript), extended with every missing call. | Vite runs `.ts` with no extra setup; the same code he already knows. |
| 6 | The page stays one file, `src/LiveStudyRoom.jsx`. | His earlier choice, kept; differs from blueprint step 3.1. ADR 0006. |
| 7 | During development the page runs against a small dev-only **fake server** (in-memory REST + WebSocket answering exactly the contract), through the real `.ts` modules. | ADR 0001. |
| 8 | Every unit gets a simplification pass: the code must stay simple enough for him to explain and defend, without dropping anything he asked for. | Agreed. |

## Identity

| # | Decision | Why / evidence |
|---|---|---|
| 9 | The team login saves the tag in `localStorage['chatsystem.user-tag-id']`; the page only reads it. No tag → "please sign in" screen; a paste-your-tag screen stays for development. Removing the key logs out (the page reacts to the `storage` event). | Old code used `sessionStorage` (`front-end/react replacement/src/api/chatApi.ts:4-7`), lost on a new tab. |
| 10 | Sent as the `x-user-tag` header on every call and `user_tag_id` in IDENTIFY, exactly as his backend reads it today. | `apps/chatsystem/src/user-tag.decorator.ts:6`, `apps/gateway/src/app/gateway.ts:153`. |

## The contract

| # | Decision | Why / evidence |
|---|---|---|
| 11 | `BACKEND-CONTRACT.md` is a **clean redesign**: one route per action, one vocabulary, no `/channels/*` aliases. Each item is marked KEEP / CHANGE / NEW, with the reason. | His answer. Duplicates today: `app.controller.ts:91-127`. |
| 12 | Live events carry the **same message object** as the API (avatar, attachments, replyTo, reactions, editedAt) in `MESSAGE_CREATE` / `MESSAGE_UPDATE`; `TYPING_START` adds `username`. Reactions carry the user ids so each page works out "mine" itself. | Today the event is thinner: `chat.service.ts` `postMessage` payload; typing: `gateway.ts:219`. |
| 13 | Opening a DM returns its real channel id + the last 50 messages; rooms and DMs then share one messages route with `before` for older pages. | DM history today: `take: 200`, no paging (`getDirectMessageHistory`). Fixes M1 (see #27). |

## Features

| # | Decision | Why / evidence |
|---|---|---|
| 14 | **Friends**: add / remove from the Profile card, instant and both ways. Contacts = friends. **Message** shows only for friends (DMs need friendship). | DM rule: `chat.service.ts` `assertFriends`. `addFriend` exists but has no route. Subject: "friends system (add/remove friends, see friends list)". ADR 0005. |
| 15 | **Replies**, **reactions** and **attachments** all get backend support. | His answer. |
| 16 | Attachments go for the full "File upload and management" minor module: images + documents, checks in the browser and on the server, access limited to readers of the room/DM, previews, upload progress, delete. Files travel **with the message** (one multipart request), stored in a Docker volume. | Subject lines 530-537. ADR 0004. |
| 17 | **Presence** lives only in the gateway (Redis); the status picker sends op 3; lists read status from Redis; changes reach friends and collective-mates. The REST presence route and `lastPresence` stop being used. | Today: two sources (`gateway.ts:207` vs `chat.service.ts` `setPresence`), and updates go to friends only (`registry.service.ts:54`). ADR 0003. |
| 18 | **Collectives**: create collective, create room (**owner only**), invite code (any member) + join with code, leave (members), delete room / delete collective (owner, with a plain-words confirm). The owner cannot leave. | Today any member creates rooms (`createCollectiveRoom` → `assertMember`). ADR 0005. |
| 19 | **Cap**: a collective holds at most **20 members**. Everyone sees "14/20 members" live; at 20/20 Invite is greyed with "Collective is full (20/20)", the owner sees a "Full" badge, and joining by code is refused inline. | His new requirement. |
| 20 | **Live membership**: every membership/friendship change publishes `MEMBERSHIP_UPDATE` through Kafka; the gateway reloads the affected users' sessions and the page refetches its lists. | Sessions are loaded once at identify (`session-loader.service.ts:19`). |
| 21 | **Voice (Huddle)**: shown disabled, "coming soon". Voice rooms cannot be created yet. | Backend is a stub (`chat.service.ts` `joinVoice`, `apps/voice-signaling`). |
| 22 | **Profiles**: view only (no editing in the MVP). | Subject asks to view user information. |
| 23 | **History**: last 50 on open, 50 older on scroll to top, rooms and DMs alike. | `before` already supported for rooms. |
| 24 | **Unread**: DM unread from the backend (survives reload); room unread counted by the page only, reset on reload. | DM read marker: `DirectChannelMember.lastReadMessageId`. |
| 25 | Not in the MVP: the "Advanced chat" module (it needs a game; this is a Discord-like service with none), profile editing, leave for owners, room-level membership. | His answers. |
| 26 | Privacy Policy / Terms of Service: handled by the team, nothing in the chat page. | His answer. |

## Quality

| # | Decision |
|---|---|
| 27 | Review items from the first feature round: M1 (DM draft wiped on channel-id change; fixed by #13), M2 (DM from a non-friend stuck unread; guard kept), M3 (dialogs trap and restore keyboard focus). |
| 28 | Polish: free image previews properly (dev double-render + unmount); Delete confirm focuses Cancel; jump-to-reply and ↑-to-edit work under a search filter; remove a leftover `console.error`, fix the shallow-indented block around `addMessage`/`send`, fix `useClickOutside` deps. Nested markdown (`**a *b* c**`) stays literal (accepted). |

## Tests and guides (added 01/11/2026)

| # | Decision | Why |
|---|---|---|
| 29 | Frontend tests: **Vitest** (he works with Vite) + **Playwright**. Each feature unit lands with its tests. | Agreed 01/11. |
| 30 | The tests exist to prove **his backend is wired right**, so they run against a target chosen by env (`VITE_API_URL` / `VITE_GATEWAY_URL`): the fake server by default, his real backend when he points them at it. Three layers: (a) Vitest request tests: `chatApi.ts` / `gatewayClient.ts` send exactly what the contract says (path, method, `x-user-tag`, body); (b) a Vitest **backend conformance suite**: real HTTP + WebSocket calls against the target, asserting every contract route, status code, response shape and live event; (c) Playwright two-user flows (send, edit, delete, react, reply, friend, DM, join a full collective, upload) against the target. Green against the fake server first; green against his backend = integration done. | Agreed 01/11: the tests show whether the backend is wired the way the page needs. |
| 31 | Small, concise guides ship in the zip: how to run (page, fake server, tests), how to integrate (env vars, CORS `FRONTEND_ORIGIN`, seed tags, run the conformance suite against your backend, read a failure), and the contract. Short, plain words. | Agreed 01/11. |

## Asked after the build (01/11/2026, the author present)

| # | Decision | Why |
|---|---|---|
| 32 | The page stays **one file** (ADR 0006 kept), although ~5 files had been suggested for speed. | His answer. |
| 33 | The page finds the gateway from **`VITE_GATEWAY_URL`**, not `GET /api/gateway/url`. Behind nginx it is `/gateway` (and `VITE_API_URL` empty): the page uses its own host, `ws(s)://<host>/gateway` and `/api/...`. | His answer: "the app can use nginx after, take the right choice". An env var set at build time covers both local ports and one host behind nginx, with no extra request. |
| 34 | Allowed files as proposed: `.png .jpg .jpeg .gif .webp .pdf .txt .md .zip .docx .xlsx .pptx`, at most 5 per message, 10 MB each (contract §13). | His answer. |

## Order of work and definition of done

1. Contract + fake server + test setup (Vitest + Playwright, target by env) + real `.ts` modules; wire what already exists (collectives, rooms, messages, DMs, presence, typing, edit/delete). From here on, every unit lands with its request tests, conformance cases and Playwright flow.
2. Review fixes M1–M3 + polish.
3. Friends.
4. Collectives: create, rooms, invite/join, leave/delete, cap 20, `MEMBERSHIP_UPDATE`.
5. History paging.
6. Replies, reactions.
7. Attachments (full module).
8. Voice "coming soon".
9. Package the zip.

**Done** = `npx vite build` passes; all three test layers are green against the fake server; every
flow works between two browsers; the Chrome console stays clean; every call the page makes appears
in the contract AND in the conformance suite; the guides are written; the zip is ready.

## The zip he takes with him

The runnable frontend (`src/`, `package.json`, `package-lock.json`, `vite.config.js`,
`index.html`), the tests (`tests/`, Vitest + Playwright configs), `BACKEND-CONTRACT.md`, the guides
(`docs/RUN.md`, `docs/INTEGRATE.md`), `docs/DECISIONS.md`, `docs/adr/*`, `CONTEXT.md`, and the fake
server (as a running example of what his backend must answer). No `node_modules`, no build output.
