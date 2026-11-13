# Membership is by collective, capped at 20; DMs are for friends only

People join a **collective** (only with an invite code), never a single room, and every member sees
every room. A collective holds at most **20 members** (shown to everyone as "14/20", refused inline
when full). Only the **owner** creates rooms, deletes rooms or deletes the collective; the owner
cannot leave. Any member can create invite codes and leave. DMs are only between **friends**;
adding a friend is instant and both ways (no request/accept), and removing ends it for both.
Membership and friendship changes reach open pages live through a `MEMBERSHIP_UPDATE` event.

## Considered Options

- A cap per room: needs a room-membership table and changes who receives messages.
- Friend requests with accept/decline: closer to real apps, but a request table, more routes and an
  incoming-requests list for no subject requirement.
- DMs with anyone: rejected; the backend already requires friendship and the subject asks for a
  friends system.
