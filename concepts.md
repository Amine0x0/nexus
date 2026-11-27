# Chat System & Live Study Room — Mentorship Guide

Welcome! This document is our living textbook and lab notebook.
- **`concepts.md` (this file)**: Deep-dive explanations, real code references from this repo, architectural "why"s, and hands-on challenges.
- **`scratch.ts`**: Your coding sandbox. Whenever you finish a challenge here, tell me **"check scratch.ts"** (or **"done"**) and I will review it like a senior engineer—evaluating correctness, edge cases, types, and performance—before we unlock the next module.

---

## Curriculum Roadmap

| Module | Topic | Key Files |
| :--- | :--- | :--- |
| **1** | **Architecture, Data Model & REST Write Path** | `prisma/schema/chat/schema.prisma`, `chatsystem/src/app.controller.ts`, `chatsystem/src/chat.service.ts` |
| **2** | **Kafka Event Backbone (Producer vs Broadcast Consumer)** | `chatsystem/src/kafka.service.ts`, `gateway/src/app/kafka.service.ts`, `gateway/src/app/config.ts` |
| **3** | **WebSocket Gateway Lifecycle & Wire Protocol** | `gateway/src/app/protocol.ts`, `gateway/src/app/gateway.ts` |
| **4** | **Gateway Indexing, Fan-Out, Presence & Concurrency** | `gateway/src/app/registry.service.ts`, `gateway/src/app/events.consumer.ts`, `gateway/src/app/presence.service.ts` |
| **5** | **Frontend Realtime Client (`GatewayClient`)** | `liveStudyRoomsPage/realtime/gatewayClient.ts`, `liveStudyRoomsPage/api/chatApi.ts` |
| **6** | **Live Study Room React State & Reconciliation** | `liveStudyRoomsPage/LiveStudyRoom.jsx`, `liveStudyRoomsPage/utils/hooks.jsx`, `components/*` |

*(Base paths: backend = `services/chat_system/src/apps/`, frontend = `frontend/src/Pages/chat/`)*

---

## Module 1: Architecture, Data Model & The Write Path

### 1.1 The Big Picture: Separation of Writes vs. Real-Time Pushes

A common beginner mistake in chat apps is letting the WebSocket server handle *everything* (authenticating users, validating payloads, writing to Postgres, saving attachments, and broadcasting). That creates a giant monolith that is hard to scale and fragile when sockets reconnect.

This codebase splits the backend into **two distinct tiers**:

```text
  Browser (Live Study Room)
     │
     ├── HTTP (POST /api/rooms/:id/messages) ──► [ Nginx ] ──► [ chatsystem (Stateless REST API) ]
     │                                                               │                │
     │                                                        1. Write to DB     2. Publish event
     │                                                               ▼                ▼
     │                                                          [ Postgres ]      [ Kafka ]
     │                                                                                │
     └── WS (/gateway) ◄──────────────────────── [ gateway (Stateful WebSocket) ] ◄───┘
                                                  - Holds open sockets
                                                  - Fans out Kafka events to local sockets
```

**Why split them?**
1. **Stateless API (`chatsystem`)** owns **validation, permissions, file uploads, and Postgres persistence**. Because it holds no open WebSockets, you can scale or restart API pods freely.
2. **Stateful Gateway (`gateway`)** is intentionally a **"dumb pipe"** (see comment in `services/chat_system/src/apps/gateway/src/app/gateway.ts:35-38`): it does *not* persist messages or validate message bodies. It only holds WebSocket connections and fans out events it consumes from Kafka.
3. **Resilience**: Notice `services/chat_system/src/apps/chatsystem/src/kafka.service.ts:4-8`: if Kafka is temporarily down, the REST API still saves messages to Postgres and returns HTTP `201`—it gracefully degrades to "no real-time push" rather than losing user data.

---

### 1.2 Key Concepts in the Data Model & API

#### Concept A: `BigInt` IDs & JSON Serialization Traps
- **Reference**: `prisma/schema/chat/schema.prisma:145-169` (`Message`), `services/chat_system/src/apps/chatsystem/src/chat.service.ts:46-74` (`shapeMessage`).
- **Why**: Postgres `BigInt` (`BIGINT` / 64-bit integer) avoids 32-bit integer overflow (`2.14B` rows) and matches Discord-style snowflake/64-bit IDs.
- **The Trap**: JavaScript's `JSON.stringify({ id: 123n })` **throws `TypeError: Do not know how to serialize a BigInt`!** And JS `number` loses precision above `2^53 - 1` (`Number.MAX_SAFE_INTEGER`).
- **The Fix in this codebase**: Every `BigInt` is converted to a `string` on the wire via `s(v)` (`v == null ? undefined : String(v)`) inside `shapeMessage` (`chat.service.ts:46-74`). Also note the comment on line 49: *"Never include userTagId"* — internal auth identifiers are stripped before sending payloads to other users!

#### Concept B: Shared Sequence Between `Channel` and `DirectChannel`
- **Reference**: `prisma/schema/chat/schema.prisma:93-113`
- **Notice the comment**: `// DirectChannel reuses it: one id space for rooms and DMs.`
- **Why**: Because `Channel` (guild rooms) and `DirectChannel` (DMs) share the same sequence `chat.channel_channel_id_seq`, a `channelId` is **globally unique** across both rooms and DMs. That means the Gateway (`registry.service.ts`) and Frontend (`GatewayClient`) can index every room and DM in a single `Map<channelId, ...>` without collisions!

#### Concept C: Trusted Gateway Header (`@UserTag()`)
- **Reference**: `services/chat_system/src/apps/chatsystem/src/user-tag.decorator.ts:12-22`
- **How it works**: The API Gateway (Nginx + auth-service) validates the user's JWT/cookie and injects `x-user-tag` onto the upstream request. `UserTag` extracts it, trims it, handles `string | string[]`, and throws `UnauthorizedException` if missing.
- **Global Pipes & Filters**: Look at `services/chat_system/src/apps/chatsystem/src/main.ts:12-14`:
  - `ValidationPipe({ whitelist: true, transform: true })` strips unknown fields from DTOs (preventing mass-assignment bugs) and transforms types.
  - `PrismaExceptionFilter` & `MulterExceptionFilter` map DB/upload errors cleanly to HTTP status codes.

#### Concept D: Grouping Flat Rows into Wire DTOs (`shapeMessage`)
- **Reference**: `services/chat_system/src/apps/chatsystem/src/chat.service.ts:67-73`
- **How it works**: In Postgres, `Reaction` is a flat join table (`messageId`, `userId`, `emoji`). On the frontend, the UI wants grouped reactions: `[{ emoji: '🔥', userIds: ['1', '2'] }]`. `shapeMessage` uses a `Map<string, string[]>` reducer to group reactions by emoji while converting every `userId` `BigInt` to a `string`.

---

## Challenge 1: Build a `BigInt`-Safe Message Shaper & Reaction Grouper

Before we touch Kafka or WebSockets, let's build the exact mental muscle for **wire shaping** in `chatsystem`.

Open **`scratch.ts`** and implement:

1. **Types**:
   - `DbMessage`: represents a raw Prisma `Message` row with:
     - `messageId: bigint`
     - `channelId: bigint | null`
     - `dmChannelId: bigint | null`
     - `authorId: bigint`
     - `content: string`
     - `createdAt: Date`
     - `editedAt: Date | null`
     - `author?: { username: string; avatarUrl: string | null; userTagId?: string | null }` (note `userTagId` may exist on the DB object!)
     - `replyTo?: { messageId: bigint; content: string; author?: { username: string } } | null`
     - `reactions?: Array<{ emoji: string; userId: bigint }>`
   - `WireMessage`: the JSON-safe output matching `shapeMessage` in `chat.service.ts:50-74` (all IDs as `string`, dates as ISO strings or `null`, `reactions` grouped as `{ emoji: string; userIds: string[] }[]`, **and never leaking `userTagId`**).

2. **Function `shapeMessage(row: DbMessage): WireMessage`**:
   - Handle `channelId ?? dmChannelId` (throw an `Error` if *both* are `null` so invalid DB states fail loudly).
   - Fallback `senderName` to `'Unknown'` if `author` is missing.
   - Group `reactions` by `emoji`, deduplicating `userId`s if the same userId appears twice for the same emoji.
   - Shape `replyTo` if present, or `null`.

3. **Mini-test at the bottom of `scratch.ts`**:
   - Create 1-2 sample `DbMessage` objects (including `bigint` literals like `42n`, a `userTagId` that must NOT appear in output, a `replyTo`, and duplicate/multiple reactions).
   - Run `JSON.stringify(shapeMessage(sample))` and assert/log the result so we can run it with `bun scratch.ts` or `npx tsx scratch.ts`!

When you're ready, write your solution in `scratch.ts` and let me know!
