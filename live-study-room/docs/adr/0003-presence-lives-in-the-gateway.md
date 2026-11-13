# Presence lives only in the gateway (Redis)

Online / idle / dnd is set over the live connection (op 3) and kept only in the gateway's Redis.
Closing the tab makes you offline for everyone within seconds. The REST presence route and the
`user.lastPresence` column stop being used; member and contact lists take their status from Redis,
and presence changes reach friends and collective-mates.

## Considered Options

- Database only: simpler to read, but a crashed or closed tab stays "online" until something resets
  it, and today the two sources already disagree (a freshly connected user shows "offline").
