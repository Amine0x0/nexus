# React Concepts Reference — `liveStudyRoomsPage`

Every React concept, hook, and architectural pattern used in `frontend/src/Pages/chat/liveStudyRoomsPage/`, explained with exact references to the codebase.

---

## 1. Component Architecture & Composition

### Split by Responsibility
- **`LiveStudyRoom.jsx`**: Root container (`LiveStudyRooms` handles auth gate; `ChatPage` owns server state, WebSocket lifecycle, and layout orchestration).
- **`components/sidebar.jsx`**: `CollectiveRail`, `CollectiveHeader`, `RoomCard`, `ContactRow`, `RequestRow`, `ProfilePanel`, `ChannelPanel`.
- **`components/stage.jsx`**: `StageHeader`, `MessageArea`, `Message`, `Composer`, `Attachments`, `EditBox`.
- **`components/roster.jsx`**: `Roster`, `MemberCard`, `ProfileModal`.
- **`components/dialogs.jsx`**: `ActionDialog`, `InviteDialog`, `MemberManagementModal`.
- **`utils/ui_primitives.jsx`**: Reusable design-system building blocks (`Icon`, `Avatar`, `Button`, `IconButton`, `Pill`, `Badge`, `Modal`, `EmptyState`, `Tab`).

### Composition Patterns Used
- **`children` prop**: Used in `Modal`, `Button`, `Pill`, `Field`, `Tab`, `RequestRow`, `ChannelPanel` (also passes JSX via a named `header` prop at `LiveStudyRoom.jsx:527`).
- **Props spreading (`...props` / `{...dropFiles}`)**:
  - `Button` (`ui_primitives.jsx:61-65`) forwards any extra HTML attributes (`type`, `disabled`, `autoFocus`, `onClick`) via `...props`.
  - `<section {...dropFiles}>` (`LiveStudyRoom.jsx:549`) spreads `onDragOver`, `onDragLeave`, `onDrop` handlers conditionally when a room is selected.
- **Render Props / Action Bags**: `messageActions` (`LiveStudyRoom.jsx:277-304`) bundles all message callbacks into one object passed down to `MessageArea` -> `Message`.

---

## 2. The `key` Prop (Not Just for `.map()`!)

React uses `key` to decide whether to **reuse** a component instance or **destroy and remount** it from scratch.

1. **User Isolation (`LiveStudyRoom.jsx:48`)**:
   ```jsx
   <ChatPage key={me.id} me={me} onSignOut={() => setMe(null)} />
   ```
   When a different user logs in, `me.id` changes. React unmounts the old `ChatPage` (closing its WebSocket and wiping all state) and mounts a brand-new `ChatPage` so zero state leaks between accounts.
2. **Room State Reset (`LiveStudyRoom.jsx:570`)**:
   ```jsx
   <MessageArea key={room?.id} ... />
   ```
   Switching rooms changes `room?.id`, automatically resetting `MessageArea`'s internal `atBottom`, `lastCount`, `unseen`, `showJump`, and `flashId` without needing manual reset code!
3. **List Keys & `<Fragment key={message.id}>` (`stage.jsx:271`)**:
   When rendering a `DaySeparator` *and* a `Message` for the same list item, `Fragment` lets you attach `key={message.id}` without adding an extra wrapper `<div>` to the DOM.

---

## 3. `useState` Patterns

- **Tri-state loading (`LiveStudyRoom.jsx:35-48`)**:
  `me` starts as `undefined` (loading), then becomes a user object (signed in) or `null` (signed out).
- **Functional state updates (`setState(prev => ...)`)**:
  Used whenever the next state depends on the previous state—especially inside async callbacks and WebSocket listeners where closures can be stale:
  - `addMessage`: `setMessages(current => current.some(i => i.id === msg.id) ? current : [...current, msg])` (`LiveStudyRoom.jsx:194`) — prevents duplicates if both REST `POST` and WebSocket `MESSAGE_CREATE` arrive.
  - `setSyncCount(count => count + 1)` (`LiveStudyRoom.jsx:137`).
- **Lazy State Initializer (`EmojiPicker.jsx:9`)**:
  `const [recent, setRecent] = useState(readRecent);` — passes the function *reference* (not `readRecent()`), so `localStorage` is only read once on mount, not on every re-render.
- **Derived State (Computed During Render, NOT Stored in `useState`)**:
  Instead of syncing extra state with `useEffect`, values are computed directly each render:
  - `partner`, `friendGone`, `blockedIds`, `shownMessages` (`LiveStudyRoom.jsx:104-107`)
  - `totalUnread` (`LiveStudyRoom.jsx:415`)
  - `canSend` (`stage.jsx:327`)
  - `groups` in `Roster` (`roster.jsx:36-40`)

---

## 4. `useRef` Patterns (Three Distinct Uses)

Unlike `useState`, mutating `ref.current` **does not trigger a re-render** and is immediately visible across closures.

1. **DOM Element References**:
   - `shellRef` (`ResizeObserver`), `list` (`scrollTo` / `scrollTop`), `textRef` (auto-resize + `focus()` + `setSelectionRange`), `input` (trigger hidden `<input type="file">`), `box` (`Modal` focus trap).
2. **Stale-Closure Escape Hatch (`LiveStudyRoom.jsx:85-91`)**:
   ```js
   const roomRef = useRef(null);
   roomRef.current = room;
   ```
   The WebSocket `useEffect(..., [])` runs **once** on mount. Its `MESSAGE_CREATE` and `TYPING_START` callbacks would otherwise capture the initial `room = null` forever. Reading `roomRef.current` and `contactsRef.current` gives those long-lived callbacks live access to the latest state without tearing down and reconnecting the WebSocket on every room switch!
3. **Mutable Instance / Timer / Lock / Metric Refs**:
   - `gatewayRef`: holds the `GatewayClient` instance.
   - `typingTimer` & `typingSentAt`: debounce/throttle typing indicators.
   - `olderFor`: in-flight guard (`LiveStudyRoom.jsx:101, 288-302`) preventing duplicate pagination requests and dropping stale responses if the user switched rooms mid-fetch.
   - `atBottom`, `lastCount`, `firstId`, `fromBottom` in `MessageArea` (`stage.jsx:200-203`): scroll tracking without causing extra re-renders.
   - `opener = useRef(document.activeElement)` in `Modal` (`ui_primitives.jsx:90`): remembers which button opened the modal so focus returns to it on close.

---

## 5. `useEffect` Patterns & Cleanup

- **Mount & Unmount Lifecycle (`[]` deps)**:
  - `GatewayClient` connection (`LiveStudyRoom.jsx:349-412`): connects on mount, unregisters all event listeners, clears timers, and calls `gateway.disconnect()` on unmount.
  - `ResizeObserver` (`LiveStudyRoom.jsx:420-432`): observes `shellRef` width to switch `'narrow' | 'medium' | 'wide'` and disconnects on unmount.
  - Global DOM listeners (`visibilitychange` in `LiveStudyRoom.jsx:342`, `pointerdown` in `hooks.jsx:47`, `keydown` in `ui_primitives.jsx:104`): always paired with `removeEventListener` in the cleanup function.
- **Race-Condition Guard (`let active = true`)**:
  Used in `LiveStudyRooms` (`LiveStudyRoom.jsx:38-42`), room loading (`LiveStudyRoom.jsx:146-158, 164-174`), and `useFileUrl` (`hooks.jsx:55-60`). If dependencies change or the component unmounts before a `Promise` resolves, cleanup sets `active = false` so the stale response never calls `setState`.
- **Resource / Memory Cleanup (`URL.revokeObjectURL`)**:
  `useAttachments` (`hooks.jsx:22`) and `useFileUrl` (`hooks.jsx:60`) revoke browser blob URLs on unmount/change to avoid memory leaks.

---

## 6. `useLayoutEffect` vs `useEffect` (`stage.jsx:238-244`)

`useLayoutEffect` runs **synchronously after DOM mutations, right before the browser paints** the screen. `MessageArea` uses it in two places where `useEffect` would cause a visible flicker or bug:
1. **Initial Scroll to Bottom (`stage.jsx:238`)**:
   ```js
   useLayoutEffect(() => { if (lastCount.current === 0 && messages.length) toBottom(false); }, [messages.length]);
   ```
   Jumps to the bottom *before* the user sees frame 1—otherwise the scroll starts at `0`, flickers, and could accidentally trigger `loadOlder()` because `scrollTop < 100`.
2. **Scroll Anchoring on Prepend (`stage.jsx:240-244`)**:
   ```js
   useLayoutEffect(() => {
       if (fromBottom.current === null || !list.current) return;
       list.current.scrollTop = list.current.scrollHeight - fromBottom.current;
       fromBottom.current = null;
   }, [messages[0]?.id]);
   ```
   When older messages are prepended above the current view, `scrollHeight` grows. Restoring `scrollTop = scrollHeight - fromBottom` before paint keeps the message the user was reading pinned in the exact same pixel position.

---

## 7. Custom Hooks (`utils/hooks.jsx`)

Custom hooks extract stateful logic into reusable `use*` functions:
- **`useCopy()`**: Returns `[copied, copy]` with a 1.5s reset timer and safe clipboard `try/catch`.
- **`useAttachments()`**: Manages pending files, validates type/size/count, creates image preview blob URLs, and revokes them on clear/unmount.
- **`useClickOutside(ref, onOutside, active)`**: Uses the **latest-callback ref pattern** (`onOutsideRef.current = onOutside`) so callers can pass inline arrow functions `() => setOpen(false)` without re-attaching the `document` listener on every render!
- **`useFileUrl(url)`**: Fetches protected file blobs (which require auth headers that `<img src>` cannot send) and turns them into revocable `blob:` URLs.

---

## 8. Controlled Inputs, Events & DOM Interop

- **Controlled Components**: `value={text}` + `onChange`, `checked={settings.notifications}`, `value={form.name}` keep React state as the single source of truth.
- **Auto-growing `<textarea>` (`stage.jsx:330-335`)**: Resets `height = 'auto'` then sets `height = Math.min(scrollHeight, 192)px` whenever `text` changes.
- **Cursor-aware Text Wrapping (`stage.jsx:347-353`)**: Reads `selectionStart`/`selectionEnd`, updates React state, and uses `requestAnimationFrame` to restore focus & selection *after* React updates the textarea value.
- **IME Composition Guard (`stage.jsx:355`)**: `!event.nativeEvent.isComposing` ensures pressing `Enter` to confirm a Japanese/Chinese/Korean IME character doesn't prematurely submit the message.
- **Event Bubbling Control (`stopPropagation`)**:
  - `ContactRow` (`sidebar.jsx:130`): clicking "Remove friend" stops propagation so it doesn't also open the DM.
  - `Modal` (`ui_primitives.jsx:109`): clicking inside the dialog box stops propagation so the backdrop's `onClose` doesn't fire.
- **Drag-and-Drop `relatedTarget` Check (`LiveStudyRoom.jsx:446`)**: `if (!event.currentTarget.contains(event.relatedTarget)) setDragging(false)` prevents the dropzone overlay from flickering when dragging over child elements.

---

## 9. Accessibility (a11y) Patterns

- **Focus Trapping & Restoration (`Modal` in `ui_primitives.jsx:88-106`)**: Moves focus inside the modal on open, wraps `Tab` / `Shift+Tab` between first and last focusable elements, closes on `Escape`, and restores focus to `opener.current` on close.
- **ARIA Roles & Live Regions**:
  - `role="dialog" aria-modal="true"` (`Modal`)
  - `role="tablist"`, `role="tab"`, `aria-selected` (`ChannelPanel` & `Tab`)
  - `role="log" aria-live="polite"` (`MessageArea` & `TypingLine` announce new messages/typing to screen readers)
  - `role="alert"` (`Refusal`, attachment errors, `toast`)
  - `role="progressbar" aria-valuemin/max/now` (upload bar in `Composer`)
