# Live Study Rooms — glossary

| Term | Meaning | Not |
|------|---------|-----|
| **Collective** | A group users belong to; shown as a round button in the left rail. API: `getCollectives()`. | "server" |
| **Collective cap** | A Collective holds at most **20 Members**. Everyone sees the count ("14/20 members"); at 20/20 Invite is greyed with "Collective is full (20/20)", the owner sees a "Full" badge, and joining with a code is refused inline ("Math 101 is full"). | room capacity |
| **Owner** | The person who created a Collective. Only the owner can create Rooms, delete a Room, or delete the Collective; the owner cannot leave (deleting is how they end it). | admin |
| **Member** | Someone who belongs to a Collective. Joins only with an Invite code, can create Invite codes, can Leave at any time. | |
| **Invite code** | A code any Member creates for a Collective; pasting it in "Join with code" makes you a Member. | link, room join |
| **Room** | A space inside a collective where people talk. Type `TEXT` or `VOICE`. API: `getRooms(collectiveId)`. | "channel" |
| **Friend** | Someone you added from their Profile. Adding is instant and both ways; removing ends it for both. Only friends can direct-message each other. | follower, request |
| **Contact** | A Friend, as listed in the Contacts tab (with last message and unread count). Opening one shows a DM room (type `DM`). | anyone you are not friends with |
| **Roster** | The members of the open room, with their presence. | |
| **Huddle** | Joining a room's voice call. **Not in the MVP**: the button shows disabled with "coming soon"; Voice rooms cannot be created yet (the type choice shows "Voice — coming soon"). | |
| **Presence** | A user's status: `online`, `idle` or `dnd`. Anything else counts as offline. | |
| **Profile** | A person's card: role, what they are doing now, presence. Opened from the roster; shows **Add friend** / **Remove friend**, and **Message** (starts a DM) only when you are friends. | |
| **Reply** | A message that quotes an earlier one; clicking the quote jumps to the original. | |
| **Reaction** | An emoji added under a message, with a count; clicking it again removes yours. | |
| **Attachment** | A file sent with a message. Images show a preview; other files show as a card to download. | |
| **Draft** | Text typed in a room but not sent yet; kept per room until sent. | |
| **Unread** | Messages that arrived in a room or DM you don't have open. DM unread is kept by the backend (survives reload; cleared when you open the DM). Room unread is counted only while the page is open and resets on reload. | |
| **History** | A room or DM opens on its last 50 messages; scrolling to the top loads the 50 before them. | |
| **User tag** | The secret string that proves who you are to the chat (64 hex chars from the seed). Sent as the `x-user-tag` header on every API call and as `user_tag_id` when the live connection opens. The team's login gives it out; chat only reads it. Whoever has your tag *is* you, so it is never shown, logged or put in a URL. | a user id (public number), a password |
| **User** | A person known to the chat backend: `userId` (public number), `username`, avatar, role title, current activity. Owned by the chat's own database schema. | |
