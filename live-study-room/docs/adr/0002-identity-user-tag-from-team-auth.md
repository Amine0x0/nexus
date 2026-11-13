# Identity is a secret user tag issued by the team's auth service, sent as `x-user-tag`

The chat has no login of its own. The team's auth service writes each user's secret `userTagId`
into the chat's own schema (through the shared Postgres instance's `migrator` role; the chat backend
reads with the read-only `chat_user` role). The team's login page saves the tag in
`localStorage['chatsystem.user-tag-id']`; the chat page only reads it, sends it as the `x-user-tag`
header on every API call and as `user_tag_id` in the WebSocket IDENTIFY. No tag means a "please sign
in" screen; for development, a paste-your-tag screen stays.

## Considered Options

- JWT with `Authorization: Bearer` (the audit blueprint's plan): rejected — the team's design
  already issues tags through the shared database, and the author kept the existing header.
- `sessionStorage` (his old code): rejected — every new tab would have to sign in again.

## Consequences

Whoever holds a tag *is* that user, so the tag is never shown, logged or put in a URL. Logout =
removing the key; the page reacts to that `storage` event.
