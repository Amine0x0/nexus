# Backend contract — what the chat page needs from your backend

This is the list of everything the chat page (`src/LiveStudyRoom.jsx`, through `src/api/chatApi.ts`
and `src/realtime/gatewayClient.ts`) asks of your backend. If your backend answers exactly this,
the page works. The fake server in `fake-server/server.js` answers exactly this too, so you can read
it as a running example.

Each item is marked:

- **KEEP** — your backend already does this; leave it.
- **CHANGE** — it exists but must change (the reason and your `file:line` are given).
- **NEW** — it does not exist yet.
- **REMOVE** — the page no longer calls it; you may delete it (nothing breaks if you keep it).

Line numbers are from your repo at `origin/master` = `dac28d0d` (28/10/2026).
`app.controller.ts` and `chat.service.ts` are in `apps/chatsystem/src/`; gateway files are in
`apps/gateway/src/app/`.

**How you check your work:** `npm run test:contract` runs one test file per section below, named
after the section (`tests/contract/02-collectives.test.ts` = §2). A red test tells you which
section to fix. See `docs/INTEGRATE.md`.

---

## §0 Basics

| Rule | Mark |
|---|---|
| REST base URL is `VITE_API_URL` (default `http://localhost:3000`); every route below starts with `/api`. | KEEP (`app.controller.ts:14`) |
| Every REST call sends the header `x-user-tag: <user tag>`. A missing or unknown tag answers **401**. | KEEP (`user-tag.decorator.ts:6`, `auth-check.service.ts:13-21`) |
| JSON in, JSON out (`Content-Type: application/json`), except the send route (multipart, §6) and file download (§8). | KEEP |
| Ids are **strings** on the wire (your BigInts as text, e.g. `"42"`). | KEEP (`chat.service.ts:43`) |
| Dates are ISO strings (`2026-11-01T10:00:00.000Z`). | KEEP |
| Status codes: a `POST` that succeeds answers **201**; `GET`, `PATCH` and `DELETE` answer **200**. These are NestJS's defaults, so you add nothing. | KEEP |
| Errors answer JSON `{ "statusCode": 403, "message": "…" }` (NestJS's default). The page shows `message` to the user, so write it in plain words. | KEEP |
| Error codes: **400** bad input · **401** bad tag · **403** not allowed (not a member, not the owner, not friends, not your message) · **404** not found · **409** the collective is full. | CHANGE (409 is new, §4) |
| Extra fields in a response are fine; the page ignores them. Missing fields are not. | — |
| CORS: allow the page's origin. Set `FRONTEND_ORIGIN` (the page runs on `http://localhost:5180`, not `5173`). Both apps read it. | CHANGE (`main.ts:10` in chatsystem, gateway `main.ts:9`) |

## §1 Me

### `GET /api/me` → `User` — NEW
Who the tag belongs to. The page needs your public user id to know which messages are yours.

```json
{ "id": "1", "username": "sara", "avatarUrl": null, "roleTitle": "Frontend mentor", "currentActivity": "Reviewing PRs" }
```

`User` = `{ id, username, avatarUrl, roleTitle, currentActivity }` (the last three may be `null`).
Hint: `UserCheckService.requireUser` (`auth-check.service.ts:13`) already finds the user.

**REMOVE** (not called by the page): `GET /users` (`app.controller.ts:28`), `GET /users/:id`
(`:33`), `PATCH /users/:id` (`:38`) — profiles are view-only and the page gets them from the
roster. `PATCH /users/me/presence` (`:44`) — presence is set through the gateway only (§11, ADR 0003).
`GET`/`POST /gateway/url` (`:18-26`) — see §11.

## §2 Collectives

`Collective` = `{ id, name, iconUrl, ownerId, memberCount, maxMembers }`, `maxMembers` is always `20`.

### `GET /api/collectives` → `Collective[]` — CHANGE
The collectives you are a member of, oldest first. Add `maxMembers: 20` (`chat.service.ts:164-192`
returns the rest already).

### `POST /api/collectives` `{ name }` → 201 `Collective` — CHANGE
Creates a collective; you become its **Owner** and its first member; it gets one room `general`.
- `name` trimmed, 1–50 characters, else **400**.
- Return the full `Collective` (today `chat.service.ts:206` returns only `{id, name}`).
- Publish `MEMBERSHIP_UPDATE` to you (§12).

### `DELETE /api/collectives/:id` → `{ ok: true }` — NEW
Owner only (**403** "Only the owner can delete this collective"), **404** unknown id. Deletes its
rooms, messages, files and invite codes. Publish `MEMBERSHIP_UPDATE` to every former member.

### `POST /api/collectives/:id/leave` → 201 `{ ok: true }` — NEW
Members only (**403** if not a member). The owner gets **403** "The owner cannot leave. Delete the
collective instead." Lowers `memberCount`. Publish `MEMBERSHIP_UPDATE` to the leaver and the
remaining members.

## §3 Rooms

`Room` = `{ id, collectiveId, name, topic, type }`, `type` is `"TEXT"` (voice is "coming soon").

### `GET /api/collectives/:id/rooms` → `Room[]` — CHANGE
Rooms of a collective, in creation order. **404** unknown collective, **403** not a member (KEEP,
`chat.service.ts:209-220`). Change: leave out `VOICE` rooms while voice is "coming soon".

### `POST /api/collectives/:id/rooms` `{ name, topic? }` → 201 `Room` — CHANGE
- **Owner only**: today any member can (`chat.service.ts:234` calls `assertMember`); a member who is
  not the owner gets **403** "Only the owner can create rooms".
- `name` 1–32 characters after trimming, stored lowercase with spaces turned into `-` (KEEP,
  `:238`); `topic` up to 120 characters, else **400**.
- `type: "VOICE"` is refused with **400** "Voice rooms are coming soon".
- Return the full `Room` (today `:247` returns `{id, name}`).
- Publish `MEMBERSHIP_UPDATE` to every member, and add the room to their live sessions (§12).

### `DELETE /api/rooms/:id` → `{ ok: true }` — NEW
Owner of the room's collective only (**403**), **403** also for an unknown room (§6 rule). Deletes
its messages and files. Publish `MEMBERSHIP_UPDATE` to every member.

## §4 Invite codes and the cap of 20

### `POST /api/collectives/:id/invites` → 201 `{ code }` — CHANGE
Any member creates a code (**403** if not a member, KEEP `chat.service.ts:274-282`).
- Answer `{ code }` (today `{ token, collectiveId }`, `:282`).
- When the collective already has 20 members: **409** "Math 101 is full (20/20)" (use the real name).

### `POST /api/invites/:code/join` → 201 `Collective` — CHANGE
- Unknown code: **404** "This invite code is not valid" (KEEP the 404, `:287`).
- Already a member: answer 201 with the collective, change nothing.
- Collective at 20 members: **409** "Math 101 is full". Check this inside the same transaction as
  the insert (`:292-299`), so two people joining at once cannot make it 21.
- Return the full `Collective` (today `{id, name}`, `:301`).
- Publish `MEMBERSHIP_UPDATE` to every member, the new one included (§12).

## §5 Members (the roster)

### `GET /api/rooms/:id/members` → `Member[]` — CHANGE
Every member of the room's collective (KEEP, `chat.service.ts:449-481`); **403** for a DM channel,
an unknown room, or a room you can't read.
`Member` = `User` + `{ status }`, `status` is `online | idle | dnd | offline`.
- Change: read `status` from the gateway's Redis key `user:<id>:presence` (`presence.service.ts:7`),
  not `user.lastPresence` (`chat.service.ts:480`). No key = `offline`. (ADR 0003)

## §6 Messages (rooms and DMs share these routes)

A DM conversation is a channel too: its `channelId` comes from §9. Every route here takes a room id
**or** a DM channel id. Can you read a channel? A room: you are a member of its collective. A DM:
you are one of the two people **and** you are still friends. Otherwise **403** (also for unknown
ids, so ids can't be probed — KEEP, `chat.service.ts:309-315`).

`Message`:
```json
{
  "id": "120", "channelId": "7", "senderId": "1", "senderName": "sara", "avatarUrl": null,
  "message": "hello **there**", "createdAt": "…", "editedAt": null,
  "attachments": [{ "id": "9", "name": "notes.pdf", "size": 48213, "type": "application/pdf", "url": "/api/files/9" }],
  "replyTo": { "id": "118", "senderName": "omar", "message": "who has the slides?" },
  "reactions": [{ "emoji": "👍", "userIds": ["1", "4"] }]
}
```
- `attachments`, `replyTo`, `reactions` are new (CHANGE `shapeMessage`, `chat.service.ts:43-52`).
  `attachments` and `reactions` are `[]` when empty; `replyTo` is `null` when not a reply or when the
  original was deleted. `url` is a path; the page adds the base URL.
- The page works out "mine" and the count of a reaction from `userIds` itself.
- This exact object is also what the live events carry (§12).

### `GET /api/rooms/:id/messages?limit=50&before=<messageId>` → `{ items, hasMore }` — KEEP
Oldest first; `before` gives the page of messages older than that id; `limit` 1–100, default 50
(KEEP, `chat.service.ts:332-352`). Only the message shape changes.

### `POST /api/rooms/:id/messages` multipart → 201 `Message` — CHANGE
One request carries the text and the files (ADR 0004). Fields of the multipart form:
- `content` — the text (today the JSON field is `message`, `app.controller.ts:115`); may be empty
  when there are files; at most 4000 characters (KEEP, `:373`).
- `replyToId` — optional; must be a message of the same channel, else **400**.
- `files` — 0 to 5 parts named `files` (§13 limits; **400** when broken).
- No text and no files: **400** "Empty message".
- In a DM channel when you are no longer friends: **403** "You must be friends to use direct
  messages" (today checked only in `sendDirectMessage`, `:596`).
- Publish `MESSAGE_CREATE` with the full message (§12).

Hint: NestJS reads multipart with `FileFieldsInterceptor([{ name: 'files', maxCount: 5 }])`.

### `PATCH /api/messages/:id` `{ content }` → `Message` — CHANGE
Was `PATCH /rooms/:roomId/messages/:messageId` with `{ message }` (`app.controller.ts:129-137`).
Your own messages only (**403** "You can only edit your own messages"), **404** unknown id, **400**
empty or over 4000. Sets `editedAt`. Publish `MESSAGE_UPDATE` with the full message.

### `DELETE /api/messages/:id` → `{ ok: true }` — CHANGE
Was `DELETE /rooms/:roomId/messages/:messageId` (`:139-146`). Your own messages only (**403**),
**404** unknown id. Also deletes its files from disk. Publish `MESSAGE_DELETE`.

**REMOVE**: `GET`/`POST /channels/:id/messages` (`app.controller.ts:101-127`, duplicates) and the
voice routes `POST /channels/:id/join-voice|leave-voice` (`:149-157`, voice is "coming soon").

## §7 Reactions

### `POST /api/messages/:id/reactions` `{ emoji }` → 201 `Reaction[]` — NEW
Toggles **your** reaction: adds it if you don't have it, removes it if you do. Answers the message's
new `reactions` array. Anyone who can read the channel (**403** otherwise, **404** unknown message).
`emoji` is 1–16 characters, else **400**. Publish `MESSAGE_UPDATE` with the full message.
Suggested table: `Reaction(messageId, userId, emoji, createdAt)`, unique on all three ids.

## §8 Files

### `GET /api/files/:id` → the file's bytes — NEW
Sends the file with its `Content-Type` and `Content-Disposition: inline; filename="…"`. Only people
who can read the file's channel (**403**), **404** unknown id. The `x-user-tag` header is required
like everywhere, so the page downloads with `fetch` and shows a blob (an `<img src>` cannot send
headers).
Store files in a Docker volume folder (e.g. `/data/uploads/<id>`), with a `File(id, messageId,
name, size, type, path)` row. Deleting a message deletes its files.

## §9 Direct messages

`Contact` = `User` + `{ status, channelId, lastMessage, lastMessageAt, unreadCount }` — one per
**friend** (Contacts = friends, ADR 0005).

### `GET /api/dms` → `Contact[]` — CHANGE
Your friends (KEEP the loop, `chat.service.ts:500-548`). Changes:
- `channelId` is never `null`: the DM channel is created when the friendship is (`addFriend` already
  does, `:656`).
- `status` from Redis like §5 (not `lastPresence`, `:528`).
- `lastMessage` = the plain text of the last message (or `null`), `lastMessageAt` its ISO date (or
  `null`); `lastActiveLabel` (`:536`) is not used.
- `unreadCount` KEEP (`:521-524`).

### `GET /api/dms/:partnerId` → `{ channelId, items, hasMore }` — CHANGE
Opens the conversation: its channel id plus the **last 50** messages, oldest first (today a bare
array of 200, `:562`). Older pages: `GET /rooms/<channelId>/messages?before=…` (§6). Not friends:
**403** (KEEP `assertFriends`, `:633`); unknown user **404**; yourself **400**.

### `PATCH /api/dms/:partnerId/read` → `{ ok: true }` — KEEP
Marks the conversation read (`app.controller.ts:179`).

Sending a DM: `POST /api/rooms/<channelId>/messages` (§6). **REMOVE** `POST /dms/:partnerId`
(`app.controller.ts:170-177`).

## §10 Friends

### `POST /api/friends/:userId` → 201 `{ ok: true }` — NEW
Adds a friend, instantly and both ways (no request to accept). Your `addFriend` does exactly this
(`chat.service.ts:638-657`); it only needs a route. **400** yourself, **404** unknown user; adding
an existing friend is fine. Publish `MEMBERSHIP_UPDATE` to both people.

### `DELETE /api/friends/:userId` → `{ ok: true }` — NEW
Removes the friendship for both. Keep the DM channel and its messages (they come back if you
become friends again), but neither side can read or send there any more (§6). Publish
`MEMBERSHIP_UPDATE` to both people.

## §11 Gateway connection

| Rule | Mark |
|---|---|
| URL: the page reads `VITE_GATEWAY_URL` (default `ws://localhost:3001/gateway`) instead of calling `GET /api/gateway/url`. One request less before connecting. Behind nginx set `VITE_GATEWAY_URL=/gateway` (and `VITE_API_URL=` empty): the page then uses its own host, `ws(s)://<host>/gateway` and `/api/...` (decided 01/11, decision #33). | CHANGE (`app.controller.ts:18-26`) |
| On connect the server sends `{ op: 10, d: { heartbeat_interval } }` (HELLO). | KEEP (`gateway.ts:74`) |
| The page sends `{ op: 2, d: { user_tag_id } }` (IDENTIFY). It no longer sends `last_message_id`: after a reconnect it fetches its lists again instead (you may drop the replay buffer). | KEEP (`gateway.ts:153`) |
| Good tag → `{ op: 0, t: "READY", d: { session_id, user: { id, username }, guild_ids, channel_ids, friends_online } }`. | KEEP (`gateway.ts:188-195`) |
| Bad tag → close code **4004**. The page stops retrying and shows the sign-in screen. | KEEP (`gateway.ts:155`) |
| Heartbeat: the page sends `{ op: 1 }` every `heartbeat_interval`; the server answers `{ op: 12 }`. | KEEP (`gateway.ts:137-142`) |
| Presence: `{ op: 3, d: { status } }`, `status` is `online`, `idle` or `dnd`. This is the **only** way to set presence. Connecting sets `online`; the last tab closing sets `offline`. | KEEP (`gateway.ts:205-209`, ADR 0003) |
| Typing: `{ op: 8, d: { channel_id } }`, sent at most every few seconds while typing. | KEEP (`gateway.ts:211`) |
| Delivery ack: `{ op: 11, d: { channel_id, last_message_id } }` after each `MESSAGE_CREATE`. It only says "received"; it never changes unread counts (a DM is marked read only by `PATCH /dms/:partnerId/read`, §9, decision #24). | KEEP (`gateway.ts:228`, stored in memory only) |

## §12 Gateway events

Every event is `{ op: 0, t: "<NAME>", d: {…} }`.

| Event | `d` | Who gets it | Mark |
|---|---|---|---|
| `MESSAGE_CREATE` | the full `Message` of §6 | everyone who can read the channel, the sender included | CHANGE: today `d` is thin (`message_id, channel_id, author, content, timestamp`, `chat.service.ts:385-394`) |
| `MESSAGE_UPDATE` | the full `Message` (after an edit **or** a reaction change) | same | CHANGE: today `{message_id, content, timestamp}` (`:418-424`); reactions are new |
| `MESSAGE_DELETE` | `{ message_id, channel_id }` | same | KEEP (`:439-445`, `events.consumer.ts:23`) |
| `TYPING_START` | `{ channel_id, user_id, username, timestamp }` | the channel's readers, not the typer | CHANGE: add `username` (`gateway.ts:219-223`; `s.username` is on the session) |
| `PRESENCE_UPDATE` | `{ user_id, status }`, `status` incl. `offline` | the user's friends **and** collective-mates | CHANGE: today friends only (`registry.service.ts:54`, `events.consumer.ts:37`) |
| `MEMBERSHIP_UPDATE` | `{}` | everyone whose collectives, rooms or friends just changed (see §2, §3, §4, §10) | NEW |

On `MEMBERSHIP_UPDATE` the page fetches its collectives, the open collective's rooms, its contacts
and the open room's members again. Before sending it, the gateway must **reload those users'
sessions** (channels, guilds, friends), because today they are loaded once at IDENTIFY
(`session-loader.service.ts:19`, `registry.service.ts:45`); otherwise a new room or a new friend's
DM gets no live events until the user reconnects.

Hint for the message events: publish `{ channel_id, message_id, type, message: shapeMessage(row) }`
to Kafka and let `events.consumer.ts:24` dispatch `d = v.message` (keep `channel_id` for routing).

## §13 Limits

| Limit | Value |
|---|---|
| Message text | 1–4000 characters (0 allowed when files are attached) |
| Files per message | at most 5 |
| File size | at most 10 MB each |
| Allowed files | by extension: images `.png .jpg .jpeg .gif .webp`; documents `.pdf .txt .md .zip .docx .xlsx .pptx` |
| Stored `type` | taken from the extension, never from the browser: `png` `image/png`, `jpg`/`jpeg` `image/jpeg`, `gif` `image/gif`, `webp` `image/webp`, `pdf` `application/pdf`, `txt` `text/plain`, `md` `text/markdown`, `zip` `application/zip`, `docx` `application/vnd.openxmlformats-officedocument.wordprocessingml.document`, `xlsx` `application/vnd.openxmlformats-officedocument.spreadsheetml.sheet`, `pptx` `application/vnd.openxmlformats-officedocument.presentationml.presentation` |
| Collective name | 1–50 characters |
| Room name / topic | 1–32 / 0–120 characters |
| Members per collective | 20 |
| Reaction emoji | 1–16 characters |

The page checks all of these before sending; the server checks them again (a browser can be
bypassed). A refused file answers **400** with its name in the message ("notes.exe: this file type
is not allowed"). The extension list is confirmed (01/11, decision #34).

## §14 How your backend gets there — checklist

- [ ] `FRONTEND_ORIGIN=http://localhost:5180` for both apps (§0).
- [ ] `GET /me` (§1).
- [ ] Collectives: `maxMembers`, full object on create, `DELETE`, `leave` with the owner refusal (§2).
- [ ] Rooms: owner-only create, refuse `VOICE`, hide voice rooms, full object, `DELETE /rooms/:id` (§3).
- [ ] Invites: `{ code }`, the cap of 20 checked in the join transaction, 409 on both routes (§4).
- [ ] Member and contact `status` read from Redis (§5, §9).
- [ ] Message shape: `attachments`, `replyTo` (a nullable `replyToId` column, `ON DELETE SET NULL`), `reactions` (§6).
- [ ] Send route: multipart, `content`, `replyToId`, `files`; friendship check for DM channels (§6).
- [ ] `PATCH`/`DELETE /messages/:id` (§6).
- [ ] Reaction table + toggle route (§7).
- [ ] File table + Docker volume + download route with the read check (§8).
- [ ] `GET /dms`: `channelId` always set, `lastMessage`, `lastMessageAt`; `GET /dms/:id` → `{channelId, items, hasMore}` (§9).
- [ ] `POST`/`DELETE /friends/:userId` (§10).
- [ ] Full message in `MESSAGE_CREATE`/`MESSAGE_UPDATE`; `username` in `TYPING_START` (§12).
- [ ] `PRESENCE_UPDATE` to collective-mates too (§12).
- [ ] `MEMBERSHIP_UPDATE` published on every membership/friendship change, after reloading sessions (§12).
- [ ] `npm run test:contract` green against your backend, then `npm run test:e2e`.
