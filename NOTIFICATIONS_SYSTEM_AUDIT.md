# Nexus Campus - Notification System Architecture & Improvement Roadmap

**Date:** 2026-11-25  
**Branch:** `fix/settings-schedule`  
**Document Target:** Comprehensive audit of the current notification mechanism, including recent Friend Request integration and Schedule 24h refactor, alongside a prioritized engineering roadmap for improvements.

---

## 1. Executive Architecture Overview

In **Nexus Campus**, notifications operate primarily as a **client-side synthetic projection** aggregated through the dashboard data pipeline:

```mermaid
flowchart TD
    subgraph Microservices & Database
        PG[(PostgreSQL: schedule, chat, study, settings)]
        US[UserSeeder - Go Microservice]
        DS[dashboard-settings - NestJS]
        CS[chat_system - WebSocket Gateway]
    end

    subgraph Client Application [React / Vite]
        DAPI[DashboardAPI.get]
        NAV[Navbar: NotificationDropdown]
        SYNTH[computeNotificationItems Engine]
        TOAST[Urgent Alarm Toast Banner]
        LOCAL[(localStorage: nexus_read_notifications)]
        CHATUI[LiveStudyRoom: GatewayClient WS]
    end

    PG -->|SQL Aggregation: Tasks, Notes, Friend Requests, Rooms| US
    US -->|JSON Pipeline /api/v1/dashboard| DS
    DS -->|Sanitized DashboardPayload| DAPI
    DAPI -->|schedules, notes, friendRequests, roomsCount| SYNTH
    SYNTH --> NAV
    SYNTH -->|dynamic.status === 'now'| TOAST
    NAV <-->|Read IDs Set| LOCAL
    CS -.->|Isolated WS Gateway /gateway| CHATUI
```

* **Aggregation Pipeline:** The `UserSeeder` Go service queries `chat.friend_request`, `schedule.schedules`, and `study.notes` in a single SQL aggregation query, passed through `dashboard-settings` (with Redis caching) to the frontend `DashboardAPI.get(userTagId)`.
* **Client-Side Synthesis:** React evaluates tasks, study notes, live rooms, and friend requests to synthesize interactive notification items on the fly.
* **Schedule 24-Hour Integration:** Task notifications now consume standardized 24-hour time (`HH:mm`) and integer minute durations (`duration: number`), completely devoid of obsolete `#tag` markers.
* **Persistence Layer:** Read status is persisted only in the browser's `localStorage` (`nexus_read_notifications`).
* **Real-time Chat Isolation:** The WebSocket gateway in `services/chat_system` is currently instantiated only inside `LiveStudyRoom.jsx` and does not yet push real-time events to the global Navbar bell.

---

## 2. How Notifications Work Currently (Deep Dive)

### 2.1 Frontend Component Architecture
The notification system lives in [`frontend/src/Pages/platform/navigation/navbar.tsx`](file:///home/hassan/Desktop/nexusCampusV-1/frontend/src/Pages/platform/navigation/navbar.tsx#L120-L555) inside `NotificationDropdown`.

#### Data Model (`NotificationItem`):
```typescript
type NotificationText = (t: ReturnType<typeof useTranslation>['t']) => string;

interface NotificationItem {
    id: string;
    title: NotificationText;
    desc: NotificationText;
    time: NotificationText;
    icon: string;
    read: boolean;
    urgent?: boolean;
    link?: string;
    timestamp?: number;
}
```

---

### 2.2 Synthetic Notification Generation (`computeNotificationItems`)

When dashboard data arrives, `computeNotificationItems` generates notifications dynamically across 5 categories:

| Category | Source Data | Trigger Condition | Notification ID | Visual Presentation | Destination |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Urgent Task Alarm** | `schedules` | `dynamic.status === 'now'` | `task-now-${task.id}` | **Urgent**: Pulsing alarm icon, amber left-border, pops down 8s toast banner | `/schedule` |
| **Friend Request** *(New)* | `friendRequests` | PENDING friend request in `chat.friend_request` | `act-sched-${elem.id}` *(see bug note)* | `menu_book` icon, shows sender username | `/Live-Study-Rooms` |
| **Completed Tasks** | `schedules` | Task `status === 'finished'` (last 3) | `act-completed-${s.id}` | `task_alt` icon, recent timestamp | `/schedule` |
| **Scheduled Tasks** | `schedules` | Task `status === 'upcoming'` (first 4) | `act-sched-${s.id}` | `calendar_month` icon, 24h start time | `/schedule` |
| **Created Notes** | `notes` | Knowledge base notes | `act-note-${n.id}` | `menu_book` icon, note title | `/notes` |
| **Live Study Rooms** | `metrics.roomsCount` | Active rooms count > 0 | `act-rooms-${roomsCount}` | `meeting_room` icon, active room count | `/live-study-rooms` |

---

### 2.3 The Friend Request Notification Flow *(Recently Added)*

1. **Database & SQL Query (`UserSeeder/main.go` lines 1060–1082):**
   ```sql
   'friendRequests', (
       SELECT COALESCE(
         jsonb_agg(
           jsonb_build_object(
             'requestId', fr.request_id,
             'fromId', fr.from_id,
             'toId', fr.to_id,
             'status', fr.status::text,
             'createdAt', fr.created_at,
             'fromUsername', sender.username,
             'fromAvatarUrl', COALESCE(sender.avatar_url, '')
           ) ORDER BY fr.created_at DESC
         ),
         '[]'::jsonb
       )
       FROM chat.friend_request fr
       JOIN chat."user" recipient ON recipient.user_id = fr.to_id
       JOIN chat."user" sender ON sender.user_id = fr.from_id
       CROSS JOIN requested r
       WHERE recipient.user_tag_id IN (r.user_tag_id, '@' || r.user_tag_id)
         AND fr.status = 'PENDING'::chat."FriendRequestStatus"
   )
   ```
2. **Backend Gateway Pass-through (`dashboard.service.ts` line 84):**
   * Sanitizes `data.friendRequests = Array.isArray(data.friendRequests) ? data.friendRequests : []`.
3. **Frontend API (`api.ts` line 209):**
   * Added `friendRequests: any[];` to `DashboardPayload`.
4. **Rendering in `navbar.tsx` (lines 269–290):**
   * Generates a notification item for each pending friend request using localized strings:
     * English: *"your peer “Alice” send you a friend request."*
     * Arabic: *"أرسل زميلك «Alice» طلب صداقة إليك."*
     * French: *"Votre camarade « Alice » vous a envoyé une demande d’ami."*

---

### 2.4 The Schedule 24-Hour & Integer Duration Integration

* **24-Hour Time Format**: Task times (`startTime`) are strictly formatted as `"14:30"`, eliminating `"AM"` and `"PM"` text strings.
* **Duration as Integer Minutes**: In `taskNowDesc`, `task.duration` is now an integer number (e.g. `45`, `60`, `90`), avoiding regex parsing overhead.
* **No Tag Chips**: Obsolete tags (`#rust`, `#algorithms`) have been purged from task notifications and modals.
* **Dynamic Real-Time Status**: The task alarm condition relies on `applyDynamicStatus(task, now)`, which recalculates against the local machine clock every 15 seconds.

---

### 2.5 Lifecycle & Zero-Idle Polling Strategy

Instead of polling the backend every 2 to 5 seconds:
1. **Fetch on Mount:** Single HTTP call to `DashboardAPI.get(userTagId)`.
2. **In-Memory Clock Check:** A 15-second `setInterval` calls `computeNotificationItems(rawDataRef.current)` against cached data. When the clock hits a task's start time, the toast pops up with **0 HTTP requests**.
3. **DOM Event Listeners:**
   * `nexus:schedule-updated`: Triggers re-fetch when an event is added/updated in the Schedule module.
   * `nexus:activity-updated`: Triggers re-fetch when notes or tasks are modified.
4. **Window Focus:** Re-evaluates tasks whenever the user focuses the browser tab.

---

## 3. Discovered Bugs, Gaps & Architectural Limitations

### 3.1 Newly Discovered Bugs in Friend Request Notifications
1. **Property Name Mismatch & ID Collision (`elem.id` vs `elem.requestId`):**
   * In `navbar.tsx` line 272: `const id = `act-sched-${elem.id}`;`
   * In `UserSeeder/main.go` line 1064: the field is named `'requestId'`, **not** `'id'`.
   * **Result:** `elem.id` evaluates to `undefined`, producing the ID `act-sched-undefined`. If there are multiple friend requests, they all share the exact same ID, breaking read-tracking! Furthermore, using the prefix `act-sched-` risks collision with scheduled task IDs.
2. **Incorrect Icon:**
   * In `navbar.tsx` line 285: `icon: 'menu_book'`. A study book icon is displayed instead of a user/friend icon like `'person_add'` or `'group'`.
3. **Route Case Sensitivity:**
   * Line 287 uses `link: '/Live-Study-Rooms'`, whereas the established route in `roomsCount` is lowercase `link: '/live-study-rooms'`.

---

### 3.2 Systemic Limitations

| Area | Current Reality | Architectural Impact |
| :--- | :--- | :--- |
| **1. Settings Disconnect** | `appNotifications` boolean in PostgreSQL (`settings.settings`) is **ignored** by `navbar.tsx`. | Even if a user disables notifications in Settings, toast alarms and badge counts still appear. |
| **2. Cross-Device Desync** | Read IDs stored in browser `localStorage`. | Opening the app on a second device or clearing browser storage marks all old notifications as unread again. |
| **3. Chat Gateway Disconnect** | Real-time WebSocket (`GatewayClient`) is isolated to `LiveStudyRoom.jsx`. | When a friend request or direct message arrives while browsing Schedule or Dashboard, the user is never notified in real-time until a page reload or tab re-focus. |
| **4. Inactive Tab Blindspot** | Only renders in-DOM floating toast. | If the browser tab is minimized or running in the background, users miss their scheduled task alarm completely. |
| **5. Ephemeral Toasts on Refresh**| `toastedIdsRef` is an in-memory `Set`. | If a task is currently happening (`status === 'now'`) and the user refreshes the page, the 8-second toast banner pops up again. |
| **6. Silent Alarms** | Purely visual banners. | No audio feedback or chime exists when an urgent event starts. |

---

## 4. Prioritized Engineering Roadmap

### Phase 1: Immediate Bugfixes & Quick Wins (Frontend)

#### 1.1 Fix Friend Request Notification Implementation
Update `navbar.tsx` lines 271–290:
```typescript
friendRequests.forEach((elem, idx: number) => {
    // 1. Fix ID using requestId to avoid undefined and prefix with act-friend-
    const reqId = elem.requestId || elem.id || idx;
    const id = `act-friend-${reqId}`;
    const dateVal = elem.createdAt;
    const parsedTime = dateVal ? new Date(dateVal).getTime() : NaN;
    const reverseRank = (totalfriendreq - 1) - idx;
    const reqTimestamp = Number.isFinite(parsedTime)
        ? parsedTime
        : Date.now() - reverseRank * 1000;

    items.push({
        id,
        title: (t) => t('notification.friendreq'),
        desc: (t) => t('notification.friendReqDesc', { title: elem.fromUsername || t('notification.untitledFriendReq') }),
        time: (t) => reverseRank === 0 ? t('notification.justNow') : t('notification.recent'),
        // 2. Fix icon to person_add
        icon: 'person_add',
        read: readIdsRef.current.has(id),
        // 3. Fix route to standardized lowercase
        link: '/live-study-rooms',
        timestamp: reqTimestamp,
    });
});
```

#### 1.2 Respect User Preference (`appNotifications`)
* Read `appNotifications` from user settings.
* When `appNotifications === false`, suppress active toast banners (`setActiveToast`) and hide the red unread badge counter on the bell icon.

#### 1.3 Cross-Tab Synchronization via `BroadcastChannel`
* Use `const channel = new BroadcastChannel('nexus_notifications')`.
* When a user marks notifications read in Tab A, broadcast `{ type: 'MARK_READ', ids }`. Tab B listens and updates its badge count instantly without requiring a page refresh.

#### 1.4 HTML5 Browser Push & Web Audio Feedback
* Prompt user for browser permission (`Notification.requestPermission()`).
* If `document.hidden === true` when a task starts, fire a native OS desktop notification.
* Play a subtle audio chime when an urgent task begins (with a mute toggle in Settings).

---

### Phase 2: Unifying Real-time Chat & Platform Notifications

#### 2.1 Elevate GatewayClient to Global Layout Context
* Move `GatewayClient` instantiation from `LiveStudyRoom.jsx` up to `DashboardLayout.tsx` (or a `RealtimeProvider`).
* Listen for:
  * `FRIEND_REQUEST_UPDATE`: Immediately re-syncs notifications or pushes the new friend request into the Navbar bell.
  * `MESSAGE_CREATE` (Direct Messages): Triggers an in-app banner: *"New message from @username"*.

---

### Phase 3: Persistent Enterprise Notification Microservice

To achieve cross-device synchronization and notification history:

#### 3.1 Proposed Database Schema
```prisma
enum NotificationType {
    TASK_ALARM
    TASK_COMPLETED
    FRIEND_REQUEST
    CHAT_DM
    STUDY_NOTE
    SYSTEM
}

model Notification {
    id        String           @id @default(cuid())
    userId    String           @map("user_id")
    type      NotificationType
    title     String
    body      String
    link      String?
    metadata  Json?            // E.g. { fromUserId: '...', taskId: '...' }
    read      Boolean          @default(false)
    createdAt DateTime         @default(now()) @map("created_at")

    @@index([userId, read])
    @@index([userId, createdAt])
    @@map("notifications")
    @@schema("settings")
}
```

#### 3.2 Real-time Event-Driven Architecture
```mermaid
sequenceDiagram
    participant UserA as Sender
    participant ChatSvc as chat_system
    participant Broker as Kafka / Redis
    participant NotifSvc as dashboard-settings
    participant DB as PostgreSQL
    participant Gateway as WebSocket Gateway
    participant UserB as Recipient (Navbar)

    UserA->>ChatSvc: Send Friend Request
    ChatSvc->>Broker: publish(FRIEND_REQUEST_SENT, { toUser, fromUser })
    Broker->>NotifSvc: consume event
    NotifSvc->>DB: INSERT INTO notifications
    NotifSvc->>Gateway: pushToUser(toUser, payload)
    Gateway-->>UserB: WS frame: NOTIFICATION_RECEIVED
    UserB->>UserB: Update Bell Badge & Show Toast
```

---

## 5. Summary Comparison Matrix

| Capability | Current State | Proposed State |
| :--- | :--- | :--- |
| **Source of Truth** | Client-side dynamic derivation | Persistent PostgreSQL database |
| **Friend Requests** | ✅ Aggregated via `UserSeeder` SQL query | ✅ Real-time via WebSocket Gateway |
| **Schedule Integration** | ✅ 24-Hour time (`HH:mm`), integer duration | ✅ 24-Hour time, integer duration |
| **Cross-Device Sync** | ❌ None (browser `localStorage`) | ✅ Persistent across all logged-in devices |
| **Chat DMs & Mentions** | ❌ Confined inside `LiveStudyRoom.jsx` | ✅ Global Navbar notification alert |
| **Tab Inactive / Background** | ❌ No notification | ✅ Native OS / Browser Web Notifications |
| **Settings Enforcement** | ⚠️ Toggle stored in DB but ignored by Navbar | ✅ Fully enforced with granular preferences |
| **Audio Feedback** | ❌ Silent visual only | ✅ Optional audio chime with mute toggle |
