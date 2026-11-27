# architecture and data module
one of the biggest mistakes is to create a websocket system that handle everything what do i mean by everything : 
* authenticating the users
* validating payloads
* writing to postgres
* saving attachments
* broadcasting

[this create a giant monolith that is hard to scale and fragile when socket reconnect]
so the solution is to splits the backend into distinct parts {services} **one service that handle the RSET API request and the other to handle the live event and the websocket connection**

```
REST API definition : {representational state transfer application programming interface }: it an interface that let softwares systems to exchange data over a network. over a predefined contract that enable the separation and and state well defining along with Stateless.

websocket connection : websocket is a protocol that used to establish a full-duplexed continues be-directional connection over a TCP establish connection {**connection upgrade**} between the server and the user , so they can exchange data as binary without the overhead of the http semantics and synchronous connection of the rest apis
```
===> overview of the architecture
```
  Browser (Live Study Room)
     │
     ├── HTTP (POST /api/rooms/:id/messages) ──► [ Nginx ] ──► [ chatsystem (Stateless REST API) ]
     │                                                               │                │
     │                                                        1. Write to DB     2. Publish event
     │                                                               ▼                ▼
     │                                                          [ Postgres ]      [ Kafka ]
     │                                                                                │
     └── WS (/gateway) ◄── ─ ───────────────────── [ gateway (Stateful WebSocket) ] ◄───┘
                                                  - Holds open sockets
                                                  - Fans out Kafka events to local sockets
```
## but why split them ? 
1. Stateless API (chat-system): this services control and own the logical actions {validation, permissions, file upload, and Postgres persistence} and because it does not own any websocket so the service can be updated freely and also i case of a fail we can restart the service with no problems.
2. Stateful Gateway: sense all the logic is owned by the chat-system the gateway acts as a dump pipe , i does not store {persist} anything in database, or validate messages bodies, it only holds Websocket connections and fans out events it consumes form kafka.
3. resilience : when kafka or gateway is down the REST api still saves messages to postgres, so the system gracefully degrades to no real-time push rather than losing connection.

## Data Module and API {main ideas}
### BigInt IDs and Json serialization traps
    because i stores the ids as bigint to serve a possible huge amount of clients and messages, and avoid the 32-bit integer overflow, i found my self in the problem of **JSON.stringify({id: 123n})** that throws : 'stringify does not know ho serialize a bigint' and also the problem that can occur if the number goes above the 32-bit it lose it precision 
    so the solution is to convert every bigint to string on the wire inside shapeMessage.
### Shared Sequence Between Channel and DirectChannel
    Because Channel (guild rooms) and DirectChannel (DMs) share the same sequence chat.channel_channel_id_seq, a channelId is globally unique across both rooms and DMs. That means the Gateway (registry.service.ts) and Frontend (GatewayClient) can index every room and DM in a single Map<channelId, ...> without collisions!
###  Trusted Gateway Header (@UserTag())
    The API Gateway (Nginx + auth-service) validates the user's JWT/cookie and injects x-user-tag onto the upstream request. UserTag extracts it, trims it, handles string | string[], and throws UnauthorizedException if missing.
Global Pipes & Filters: Look at services/chat_system/src/apps/chatsystem/src/main.ts:12-14:
ValidationPipe({ whitelist: true, transform: true }) strips unknown fields from DTOs (preventing mass-assignment bugs) and transforms types.
PrismaExceptionFilter & MulterExceptionFilter map DB/upload errors cleanly to HTTP status codes.

### Grouping Flat Rows into Wire DTOs
    : In Postgres, Reaction is a flat join table (messageId, userId, emoji). On the frontend, the UI wants grouped reactions: [{ emoji: '🔥', userIds: ['1', '2'] }]. shapeMessage uses a Map<string, string[]> reducer to group reactions by emoji while converting every userId BigInt to a string.



# chat service Routes

All routes in `apps/chatsystem/src/app.controller.ts` live under the `/api` prefix and require `@UserTag()` (`x-user-tag` header).

### Users & Presence (`ChatService`)
- `GET /api/me` — Get or bootstrap the current user
- `GET /api/users` — List users
- `GET /api/users/:id` — Get a user by ID
- `PATCH /api/users/:id` — Update user profile (`UpdateUserDto`)
- `PATCH /api/users/me/presence` — Update presence status (`PresenceDto`)

### Collectives, Rooms & Invites (`ChatService`)
- `GET /api/collectives` — List collectives the user belongs to
- `POST /api/collectives` — Create a collective (`CreateCollectiveDto`)
- `DELETE /api/collectives/:id` — Delete a collective
- `POST /api/collectives/:id/leave` — Leave a collective
- `GET /api/collectives/:id/rooms` — List rooms in a collective
- `POST /api/collectives/:id/rooms` — Create a room (`CreateRoomDto`)
- `DELETE /api/rooms/:id` — Delete a room
- `POST /api/collectives/:id/invites` — Create an invite code
- `POST /api/invites/:code/join` — Join a collective via invite code
- `GET /api/rooms/:id/members` — List members of a room

### Messages, Reactions & Files (`ChatService`)
- `GET /api/rooms/:id/messages` — Get paginated messages (`limit`, `before`)
- `GET /api/channels/:id/messages` — Alias for `GET /api/rooms/:id/messages`
- `POST /api/rooms/:id/messages` — Send a message with up to 5 files, 10 MB max each (`CreateMessageDto` + `FileFieldsInterceptor`)
- `PATCH /api/messages/:id` — Edit a message (`EditMessageDto`)
- `DELETE /api/messages/:id` — Delete a message
- `POST /api/messages/:id/reactions` — Toggle a reaction (`ReactionDto`)
- `GET /api/files/:id` — Download/stream an uploaded file from disk

### Voice (`ChatService`)
- `POST /api/channels/:id/join-voice` — Join a voice channel
- `POST /api/channels/:id/leave-voice` — Leave a voice channel

### Direct Messages (`ChatService`)
- `GET /api/dms` — List DM conversations
- `GET /api/dms/:partnerId` — Open/fetch DM history with a partner
- `PATCH /api/dms/:partnerId/read` — Mark DM conversation as read
- `DELETE /api/dms/:partnerId` — Delete/hide DM conversation

### Friends, Requests & Blocks (`SocialService`)
- `GET /api/friends/requests` — List incoming & outgoing friend requests
- `POST /api/friends/requests` — Send a friend request (`FriendRequestDto`)
- `DELETE /api/friends/requests/:id` — Cancel an outgoing friend request
- `POST /api/friends/requests/:id/accept` — Accept a friend request
- `POST /api/friends/requests/:id/decline` — Decline a friend request
- `DELETE /api/friends/:userId` — Remove a friend
- `GET /api/blocks` — List blocked users
- `PUT /api/blocks/:userId` — Block a user
- `DELETE /api/blocks/:userId` — Unblock a user

### Collective Moderation (`SocialService`)
- `PATCH /api/collectives/:id` — Rename a collective (`UpdateCollectiveDto`)
- `DELETE /api/collectives/:id/members/:userId` — Kick/ban a member
- `GET /api/collectives/:id/bans` — List banned users
- `DELETE /api/collectives/:id/bans/:userId` — Unban a user
- `PUT /api/collectives/:id/mutes/:userId` — Mute a member
- `DELETE /api/collectives/:id/mutes/:userId` — Unmute a member

All routes in `apps/chatsystem/src/app.controller.ts` live under the `/api` prefix and require `@UserTag()` (`x-user-tag` header).

### Users & Presence (`ChatService`)
- `GET /api/me` — Get or bootstrap the current user
- `GET /api/users` — List users
- `GET /api/users/:id` — Get a user by ID
- `PATCH /api/users/:id` — Update user profile (`UpdateUserDto`)
- `PATCH /api/users/me/presence` — Update presence status (`PresenceDto`)

### Collectives, Rooms & Invites (`ChatService`)
- `GET /api/collectives` — List collectives the user belongs to
- `POST /api/collectives` — Create a collective (`CreateCollectiveDto`)
- `DELETE /api/collectives/:id` — Delete a collective
- `POST /api/collectives/:id/leave` — Leave a collective
- `GET /api/collectives/:id/rooms` — List rooms in a collective
- `POST /api/collectives/:id/rooms` — Create a room (`CreateRoomDto`)
- `DELETE /api/rooms/:id` — Delete a room
- `POST /api/collectives/:id/invites` — Create an invite code
- `POST /api/invites/:code/join` — Join a collective via invite code
- `GET /api/rooms/:id/members` — List members of a room

### Messages, Reactions & Files (`ChatService`)
- `GET /api/rooms/:id/messages` — Get paginated messages (`limit`, `before`)
- `GET /api/channels/:id/messages` — Alias for `GET /api/rooms/:id/messages`
- `POST /api/rooms/:id/messages` — Send a message with up to 5 files, 10 MB max each (`CreateMessageDto` + `FileFieldsInterceptor`)
- `PATCH /api/messages/:id` — Edit a message (`EditMessageDto`)
- `DELETE /api/messages/:id` — Delete a message
- `POST /api/messages/:id/reactions` — Toggle a reaction (`ReactionDto`)
- `GET /api/files/:id` — Download/stream an uploaded file from disk

### Voice (`ChatService`)
- `POST /api/channels/:id/join-voice` — Join a voice channel
- `POST /api/channels/:id/leave-voice` — Leave a voice channel

### Direct Messages (`ChatService`)
- `GET /api/dms` — List DM conversations
- `GET /api/dms/:partnerId` — Open/fetch DM history with a partner
- `PATCH /api/dms/:partnerId/read` — Mark DM conversation as read
- `DELETE /api/dms/:partnerId` — Delete/hide DM conversation

### Friends, Requests & Blocks (`SocialService`)
- `GET /api/friends/requests` — List incoming & outgoing friend requests
- `POST /api/friends/requests` — Send a friend request (`FriendRequestDto`)
- `DELETE /api/friends/requests/:id` — Cancel an outgoing friend request
- `POST /api/friends/requests/:id/accept` — Accept a friend request
- `POST /api/friends/requests/:id/decline` — Decline a friend request
- `DELETE /api/friends/:userId` — Remove a friend
- `GET /api/blocks` — List blocked users
- `PUT /api/blocks/:userId` — Block a user
- `DELETE /api/blocks/:userId` — Unblock a user

### Collective Moderation (`SocialService`)
- `PATCH /api/collectives/:id` — Rename a collective (`UpdateCollectiveDto`)
- `DELETE /api/collectives/:id/members/:userId` — Kick/ban a member
- `GET /api/collectives/:id/bans` — List banned users
- `DELETE /api/collectives/:id/bans/:userId` — Unban a user
- `PUT /api/collectives/:id/mutes/:userId` — Mute a member
- `DELETE /api/collectives/:id/mutes/:userId` — Unmute a member

==================================================
# Database Access (`PrismaService`)

This service uses **Prisma** as its TypeScript ORM layer over PostgreSQL inside the Node.js runtime. `PrismaService` extends `PrismaClient` and acts as a NestJS injectable provider configured with `@prisma/adapter-pg` (`PrismaPg`) and the service's database connection string from `process.env`.

- **Type-safe queries:** Exposes generated Prisma Client models and TypeScript types instead of scattering raw SQL strings across business logic.
- **Centralized initialization:** Configures the `PrismaPg` adapter once when NestJS instantiates the service module, avoiding repeated `PrismaClient` setup across feature services.
- **Database boundary:** Translates typed calls into database operations while still allowing raw parameterized queries (`$queryRaw` / `$executeRaw`) when database-specific SQL is needed.

## Technical Needs for Prisma Inside `chat-system`

1. **Typed Abstraction Over Direct Database Queries:** Instead of scattering raw SQL strings, manual result typing, and connection handling across every module, Prisma exposes generated TypeScript methods through an injectable NestJS service (`PrismaService`) backed by a driver adapter in the Node.js runtime. Calling `prisma.user.findMany({ where: { active: true } })` still executes real SQL over a TCP or socket connection, acquires a connection from the pool, runs inside database transactions, and relies on PostgreSQL constraints (`UNIQUE`, foreign keys, `NOT NULL`) at the storage layer.

2. **Faster CRUD Without Replacing Database Architecture:** Prisma cuts CRUD boilerplate and catches schema/type mismatches at TypeScript compile time. However, real-world chat workloads—such as multi-table history lookups, `EXPLAIN ANALYZE` query plans, missing indexes, N+1 queries, row or table lock contention, and connection pool exhaustion—still require inspecting emitted SQL and tuning the PostgreSQL engine directly.

3. **Escape Hatch for Custom SQL and Observability:** Using Prisma does not lock the service out of SQL-specific features. Engineers can enable query logging/events to inspect generated statements and use parameterized raw queries (`$queryRaw` and `$executeRaw`) when a query needs custom PostgreSQL expressions or performance tuning.



```
i used in my project Prisma as an ORM, 
PrismaService is nestjs injectable provider, that extends Prisma client and provide a type safe database access across the service withing the NodeJs runtime.
it initializes PrismaClient with a driver adapter PrismaPg along with env connection configuration,
so database queries, transactions, and lifecycle cleanup are encapsulated in one place rather than instantiating separate clients across modules
```