## 1. `services/UserSeeder/main.go`

### 1.1 `cleanupUserContent` — new function

```go
func cleanupUserContent(ctx context.Context, tx pgx.Tx, userTagID string, schemas map[string]bool) ([]string, error)
```

The seeder's generic delete loop (`DELETE FROM <table> WHERE user_tag_id = $1`) only
covers tables that actually have a `user_tag_id` column. Two groups are missed:

| Content | Why the loop misses it |
|---|---|
| `chat.message` / `chat.guild` / `chat.invite` | linked through `author_id` / `owner_id` / `created_by_id`, and those FKs are `RESTRICT` |
| `study."Note"` / `"Folder"` / `"Roadmap"` / `"NoteLink"` | `"userId"` stores the raw user tag and has **no** FK |

`cleanupUserContent` runs **inside the existing `deleteHandler` transaction, before**
the user rows are removed:

1. it collects `chat.file.path` for every attachment authored by the user, so the blobs
   can be unlinked after the commit;
2. chat, in dependency order: reactions → files → messages → DM members → guild members
   → friend requests → friendships → blocks → guild bans → invites → guilds owned by the
   user (their channels/roles/messages cascade);
3. study: `NoteLink` (both directions) → `Note` → `Folder` → `Roadmap`.

The `OR banned_by_id` clause on `chat.guild_ban` matters: a ban row created *by* the
deleted user still references them and would otherwise block the user-row delete.

`schedule` and `settings` need no special SQL — their rows cascade when the generic
loop deletes their `users` row — so the function is scoped by the `schemas` selector
already supported by `DELETE /user` (`?schemas=chat,study,schedule,settings`).

The statements are plain `DELETE`s, so calling the function twice is harmless. No
schema change, no new FK, no cascade that could rewrite other members' history.

### 1.2 `deleteHandler` — call site and blob cleanup

Before the transaction the handler builds `wanted` from the selected tables
(`map[schema]bool`). Inside `pgx.BeginFunc`, when this is not a dry run, it calls
`cleanupUserContent` first and keeps the returned paths:

```go
removedFiles, cleanupErr = cleanupUserContent(ctx, tx, id, wanted)
```

Nothing else in the loop changed. After the transaction commits, the blobs are removed
best-effort — a read-only or missing volume only logs, because the DB rows are already
gone:

```go
for _, path := range removedFiles { os.Remove(path) }
```

The JSON response gains `removedFiles` (count). `dryRun=1` still returns counts only and
writes nothing.

`docker-compose.yml` mounts `chat_uploads:/data/uploads` into `user-seeder` so the paths
written by `chat-system` (`UPLOAD_DIR=/data/uploads`) resolve there too.

### 1.3 `exportHandler` — new `GET /export`

Registered next to the dashboard route (`app.Get("/export", user, exportHandler(dbPool))`)
and protected by the same `X-Seeder-Key`. It returns the full, untruncated workspace:

- `profile`, `schedules`, `notes`, `peers` from `dashboardQuery`;
- `roadmaps` (`study."Roadmap"`), `messages` (latest 2000, ordered), `settings`;
- `metrics` with the counts, including `messagesCapped`.

`dashboardQuery` now takes a second boolean bind parameter:

```sql
'content', CASE WHEN $2::boolean THEN n.content ELSE left(n.content, 120) END,
```

`dashboardHandler` passes `false` (unchanged 120-char preview for the dashboard UI);
`exportHandler` passes `true` and gets complete note bodies.

---

## What changed in `deleteHandler` (The Deletion Fix)

Before your edits, the code had a blind spot. It looped through all tables and tried to run a simple delete:

```sql
DELETE FROM table WHERE user_tag_id = $1
```

This failed for two reasons:

- **The Chat Tables:** Chat records are tied together with strict rules (`RESTRICT` foreign keys). If you try to delete a user or a message while comments, file attachments, or guild memberships still point to them, the database panics and stops you.
- **The Study Tables:** Study notes, folders, and roadmaps don't use foreign keys at all; they just store the user tag as a plain text string in a column named `"userId"`, so the old loop completely ignored them.

### How the fix solves it

- **`cleanupUserContent` runs first:** Inside the transaction, before touching the main user record, this new function cleans up everything in the right order. For chat, it deletes reactions, files, messages, and memberships step-by-step so there are no foreign key violations. For study, it directly wipes out the user's notes, folders, and roadmaps.
- **Cleaning up physical file uploads:** When a user is deleted, their chat file attachments would otherwise sit on the server's hard drive forever as dead files. The code now grabs their file paths right before deleting the database rows, and then safely deletes those files from the disk afterward. (We do this "best-effort" after committing to the database so that if the hard drive ever has an issue, it won't break or cancel the user's deletion from the database.)

---

## What changed in `exportHandler` (The New Export Feature)

We needed a way to pull a user's entire workspace data (for GDPR data requests), but the existing dashboard query was built specifically for the UI—meaning it shortened all notes down to a quick 120-character preview.

### How the fix solves it

- **Reusable Dashboard Query:** Instead of rewriting a massive query from scratch, we updated the existing dashboard query to take a simple true/false switch:
  - When the dashboard asks, it passes `false` → gets the fast, 120-character note previews.
  - When the export asks, it passes `true` → gets the full, complete note contents.
- **Pulling the Rest of the Data:** The export endpoint also gathers the user's roadmaps, settings, and up to 2,000 of their most recent chat messages (capped at 2,000 so a single user with years of chat history doesn't crash the server or cause a timeout), and packages everything neatly into one JSON download.
