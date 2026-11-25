# Nexus Campus - Notification System Architecture & Improvement Roadmap

**Date:** 2026-11-25  
**Document Target:** Comprehensive audit of the current notification mechanism and a prioritized engineering roadmap for improvements.

---

## 1. Executive Overview

In the current **Nexus Campus** codebase, there is **no dedicated backend notification microservice or database table**. Instead, notifications operate as a **client-side synthetic projection**:

```mermaid
flowchart TD
    subgraph Backend Services
        SS[schedule-service]
        ST[study-service]
        CS[chat_system]
        US[UserSeeder / dashboard-settings]
    end

    subgraph Frontend Client [Browser / React]
        DAPI[DashboardAPI.get]
        NAV[Navbar: NotificationDropdown]
        SYNTH[computeNotificationItems Engine]
        TOAST[Urgent Alarm Toast]
        LOCAL[(localStorage: nexus_read_notifications)]
        CHATUI[LiveStudyRoom: GatewayClient WS]
    end

    US -->|Aggregates Tasks, Notes, Rooms| DAPI
    DAPI -->|schedules, notes, roomsCount| SYNTH
    SYNTH --> NAV
    SYNTH -->|dynamic.status === 'now'| TOAST
    NAV <-->|Read IDs Set| LOCAL
    CS -.->|Isolated WS Gateway| CHATUI
```

* **Aggregation Point:** The frontend queries `DashboardAPI.get(userTagId)` on mount and upon specific events.
* **Client-Side Synthesis:** React dynamically evaluates tasks, notes, and study rooms to synthesize notification items.
* **Persistence:** Read status is persisted only in browser `localStorage`.
* **Real-time Chat Isolation:** The WebSocket gateway in `services/chat_system` is isolated to `LiveStudyRoom.jsx` and does not feed into the global notification center.

---

## 2. How Notifications Work Currently (Deep Dive)

### 2.1 Frontend Component Architecture
The notification system is implemented inside [`frontend/src/Pages/platform/navigation/navbar.tsx`](file:///home/hassan/Desktop/nexusCampusV-1/frontend/src/Pages/platform/navigation/navbar.tsx#L120-L555) via the `NotificationDropdown` component.

#### Data Model (`NotificationItem`):
```typescript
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

### 2.2 Synthetic Notification Generation (`computeNotificationItems`)
When dashboard data is fetched, `computeNotificationItems` generates notifications on the fly:

| Category | Trigger Condition | Notification ID | Priority / Style | Destination Link |
| :--- | :--- | :--- | :--- | :--- |
| **Urgent Task Alarm** | `applyDynamicStatus(task, now).status === 'now'` | `task-now-${task.id}` | **Urgent (Flashing bell, pulse badge, pop-down toast for 8s)** | `/schedule` |
| **Completed Tasks** | Task `status === 'finished'` (last 3 items) | `act-completed-${s.id}` | Normal (`task_alt` icon) | `/schedule` |
| **Scheduled Tasks** | Task `status === 'upcoming'` (first 4 items) | `act-sched-${s.id}` | Normal (`calendar_month` icon) | `/schedule` |
| **Created Notes** | Study notes from knowledge base | `act-note-${n.id}` | Normal (`menu_book` icon) | `/notes` |
| **Live Study Rooms** | Active study rooms (`roomsCount > 0`) | `act-rooms-${roomsCount}` | Normal (`meeting_room` icon) | `/live-study-rooms` |

### 2.3 Toast Alarm System
When a scheduled task's start time arrives while the user is browsing the platform:
1. `dynamic.status === 'now'` triggers.
2. `toastedIdsRef` (in-memory React ref) checks if this ID was toasted during this session.
3. If not yet toasted, it sets `activeToast(notif)`.
4. A floating top-right banner slides down with soundless visual pulsing, displaying an **"Open Schedule"** action button and auto-dismissing after 8 seconds.

### 2.4 State Management & Persistence
* **Read Status:** Stored in browser `localStorage.getItem('nexus_read_notifications')` as a JSON array of string IDs.
* **Mark as Read:** Clicking a notification marks it read in local state and updates `localStorage`.
* **Mark All Read:** Appends all current notification IDs to `localStorage`.
* **Toasted IDs:** Kept strictly in memory (`useRef<Set<string>>(new Set())`).

### 2.5 Lifecycle & Zero-Idle Polling Strategy
Rather than polling the server every few seconds with HTTP requests, `navbar.tsx` uses an **event-driven + in-memory clock** strategy:
1. **Initial Mount:** Single HTTP call to `DashboardAPI.get(userTagId)`.
2. **In-Memory Clock Check:** Every 15 seconds (`setInterval`), it re-computes `applyDynamicStatus` against the cached data. If a task transition from `'upcoming'` to `'now'` occurs, the toast triggers with **zero network traffic**.
3. **Event Listeners:** Listens for `window.addEventListener('nexus:schedule-updated')` and `'nexus:activity-updated'`. Whenever the user creates/updates a schedule item or study note in the UI, an event is dispatched to refresh the dashboard cache.
4. **Tab Focus:** Refreshes on `window.addEventListener('focus')`.

### 2.6 User Settings Disconnect (`appNotifications`)
* In [`settings.tsx`](file:///home/hassan/Desktop/nexusCampusV-1/frontend/src/Pages/platform/settingsPage/settings.tsx) and [`NotificationsSection.tsx`](file:///home/hassan/Desktop/nexusCampusV-1/frontend/src/Pages/platform/settingsPage/components/NotificationsSection.tsx), users can toggle **"Show Notifications"** (`appNotifications: boolean`).
* This setting is saved in PostgreSQL (`settings.settings.app_notifications`).
* **Current Disconnect:** `NotificationDropdown` in `navbar.tsx` does **not** check `appNotifications`. Even if the user disables notifications, the toast popup and badge count continue to render.

### 2.7 Chat & Real-Time Isolation
* `services/chat_system` has an event-driven WebSocket gateway (`/gateway`) connected to Kafka (`TOPICS.messages`, `TOPICS.presence`, `TOPICS.voice`, `TOPICS.membership`).
* The WebSocket connection (`GatewayClient`) is instantiated **only** when the user enters [`LiveStudyRoom.jsx`](file:///home/hassan/Desktop/nexusCampusV-1/frontend/src/Pages/chat/liveStudyRoomsPage/LiveStudyRoom.jsx#L350).
* There is no connection between chat messages / friend requests and the top navigation bar.

---

## 3. Current Limitations & Architectural Gaps

| Area | Current Behavior | Problem / Limitation |
| :--- | :--- | :--- |
| **1. Cross-Device Sync** | Read state stored in `localStorage` | If a user opens Nexus Campus on another device or browser, all notifications appear unread again. Clearing cache resets everything. |
| **2. Settings Enforcement** | `appNotifications` setting in DB is ignored by Navbar | Users cannot turn off notifications; the toggle has no effect on the UI. |
| **3. Chat Disconnect** | Chat messages and friend requests stay inside the chat view | Users working on Schedule or Notes never know when someone sends them a direct message or friend invite. |
| **4. OS / Browser Push** | Only in-app DOM floating banner | If the user minimizes the browser or switches tabs, they miss their task alarm completely. |
| **5. Ephemeral Tasks on Reload**| Memory-only `toastedIdsRef` | Refreshing the page while a task is in progress (`status: 'now'`) causes the popup toast to appear again. |
| **6. No Audio Feedback** | Purely visual | Urgent task alarms can be easily overlooked if the user is looking at another screen. |
| **7. Multi-Tab Sync** | State maintained per-tab in React state | Marking a notification read in tab A leaves tab B showing the unread badge until page reload. |

---

## 4. Prioritized Improvement Roadmap

### Phase 1: Immediate Enhancements (Frontend & Quick Wins)

#### 1.1 Respect `appNotifications` Setting
Pass `appNotifications` from user settings or `AuthContext` into `NotificationDropdown`:
* If `appNotifications === false`, suppress toast popups and hide the unread badge counter.
* Keep the dropdown available if clicked, or show a disabled message with a link to Settings.

#### 1.2 Cross-Tab Sync via `BroadcastChannel`
Replace tab-isolated state with the standard `BroadcastChannel('nexus_notifications')`:
* When Tab A calls `markAsRead(id)` or `markAllRead()`, broadcast `{ type: 'READ', id }`.
* Tab B receives the message and updates its state instantly without a page reload.

#### 1.3 HTML5 Browser Notification API Integration
When `appNotifications` is enabled, prompt the user for browser notification permission:
```typescript
if ("Notification" in window && Notification.permission === "default") {
    await Notification.requestPermission();
}
```
When an urgent task time arrives and `document.hidden === true`:
```typescript
new Notification(t('notification.taskNowTitle', { title: task.title }), {
    body: t('notification.taskNowDesc', { title: task.title, time: task.startTime, duration: task.duration }),
    icon: '/favicon.ico',
});
```

#### 1.4 Web Audio Chime for Urgent Alarms
Add a subtle, pleasant audio chime using the Web Audio API (or a lightweight `.mp3`) when a task starts, with a mute toggle in Settings.

---

### Phase 2: Platform Integration (Bridging Chat & Global Navbar)

#### 2.1 Global Realtime Gateway Provider
Elevate `GatewayClient` from `LiveStudyRoom.jsx` to a global React context (`RealtimeContext`) wrapped around the authenticated platform layout:
* **Event Ingestion:** Listen for `MESSAGE_CREATE` (where channel is a DM), `FRIEND_REQUEST_UPDATE`, and `ROOM_INVITE`.
* **Push to Notification Center:** Automatically prepend incoming direct messages and friend requests to the notification list with an interactive action button (e.g. "Accept Request" or "Reply").

---

### Phase 3: Robust Backend Notification Architecture (Enterprise Grade)

For persistent, cross-device, and scalable notifications, introduce a dedicated backend notification pipeline.

#### 3.1 Proposed Database Schema (`prisma/schema/notification/schema.prisma` or in `settings`)
```prisma
enum NotificationType {
    TASK_ALARM
    TASK_COMPLETED
    CHAT_DM
    FRIEND_REQUEST
    STUDY_NOTE
    SYSTEM_ANNOUNCEMENT
}

model Notification {
    id        String           @id @default(cuid())
    userId    String           @map("user_id")
    type      NotificationType
    title     String
    body      String
    link      String?
    data      Json?            // Arbitrary payload (e.g. sender avatar, entity ID)
    read      Boolean          @default(false)
    createdAt DateTime         @default(now()) @map("created_at")
    updatedAt DateTime         @updatedAt @map("updated_at")

    @@index([userId, read])
    @@index([userId, createdAt])
    @@map("notifications")
}
```

#### 3.2 Granular Notification Settings (`Settings` model extension)
Expand `Settings` beyond the single `appNotifications` boolean:
```prisma
model Settings {
    ...
    appNotifications     Boolean @default(true) @map("app_notifications")
    notifyTaskAlarms     Boolean @default(true) @map("notify_task_alarms")
    notifyChatMessages   Boolean @default(true) @map("notify_chat_messages")
    notifyFriendRequests Boolean @default(true) @map("notify_friend_requests")
    soundEnabled         Boolean @default(true) @map("sound_enabled")
    browserPushEnabled   Boolean @default(false) @map("browser_push_enabled")
}
```

#### 3.3 Event-Driven Backend Architecture
```mermaid
sequenceDiagram
    participant Schedule as schedule-service
    participant Chat as chat_system
    participant Broker as Kafka / Redis PubSub
    participant NotifSvc as notification-service
    participant DB as PostgreSQL
    participant Gateway as WebSocket Gateway
    participant Client as Frontend (Navbar)

    Schedule->>Broker: publish(TASK_DUE, { userId, taskId, title })
    Chat->>Broker: publish(CHAT_DM, { toUserId, fromUser, preview })
    Broker->>NotifSvc: consume(events)
    NotifSvc->>DB: INSERT INTO notifications
    NotifSvc->>Gateway: pushToUser(userId, notification)
    Gateway-->>Client: WS frame: NOTIFICATION_CREATE
    Client->>Client: Play chime / Show Toast / Increment Badge
```

---

## 5. Summary Comparison Matrix

| Capability | Current State | Proposed Upgraded State |
| :--- | :--- | :--- |
| **Source of Truth** | Client-side dynamic derivation | Persistent PostgreSQL database |
| **Cross-Device Sync** | ❌ None (local browser storage) | ✅ Real-time across all logged-in devices |
| **Chat & Friend Alerts** | ❌ Isolated in chat room view | ✅ Unified in main navigation bar |
| **Tab Inactive / Background** | ❌ No notification | ✅ Native OS / Browser Web Notifications |
| **Notification Settings** | ⚠️ Toggle exists in DB but ignored by UI | ✅ Fully enforced with granular preferences |
| **Sound / Audio Alerts** | ❌ None | ✅ Optional audio chime with mute toggle |
| **Performance Overhead** | Zero idle network calls (client evaluation) | WebSockets with fallback to REST API |
