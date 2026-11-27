# Tailwind CSS Reference — `liveStudyRoomsPage`

Every Tailwind utility class and custom token used across `frontend/src/Pages/chat/liveStudyRoomsPage/`, grouped by what it does and where you can see it in action.

---

## 1. Tailwind v4 Setup & Custom Design Tokens (`chat.css`)

This page uses **Tailwind CSS v4** (`@import "tailwindcss";` in `chat.css:1`). Instead of a `tailwind.config.js`, custom colors, fonts, font sizes, and animations are registered directly in CSS via `@theme inline` (`chat.css:55-82`).

### Surface Elevation Hierarchy (Dark/Light Theme Aware)
The UI layers panels from darkest/deepest (`app` / `lowest`) to highest (`highest`), mapped to CSS variables so theme switching works automatically:

| Utility Class | CSS Variable | Job in `liveStudyRoomsPage` |
| :--- | :--- | :--- |
| `bg-app` | `--app` | Outer page backdrop (`LiveStudyRoom.jsx:515`) |
| `bg-rail` | `--rail` | Far-left collective icon rail (`sidebar.jsx:26`) |
| `bg-lowest` | `--lowest` | App shell container, profile footer, code blocks, modal inner cards (`LiveStudyRoom.jsx:516`, `sidebar.jsx:237`) |
| `bg-low` | `--low` | Left `ChannelPanel` & right `Roster` sidebars, `RoomCard` (`sidebar.jsx:222`, `roster.jsx:42`) |
| `bg-surface` | `--surface` | Main center chat stage (`LiveStudyRoom.jsx:549`) |
| `bg-cont` | `--cont` | Elevated containers: `FileCard`, reaction pills, hover toolbar, `Modal` (`stage.jsx:75`, `ui_primitives.jsx:110`) |
| `bg-high` | `--high` | Active contact row, composer box, ghost buttons (`sidebar.jsx:112`, `stage.jsx:369`) |
| `bg-highest` | `--highest` | Popovers, dropdown menus, `EmojiPicker`, toast notifications (`sidebar.jsx:74`, `LiveStudyRoom.jsx:692`) |

### Semantic Color Tokens
| Token | Classes | Meaning |
| :--- | :--- | :--- |
| `text` / `muted` / `subtle` | `text-text`, `text-muted`, `text-subtle` | Primary text, secondary/hint text, variant text |
| `on-surface` | `text-on-surface` | Message body text (`stage.jsx:157`) |
| `primary` / `primary-c` / `on-primary-c` | `text-primary`, `bg-primary-c`, `text-on-primary-c` | Brand accent, primary buttons, unread `Badge`, active rings |
| `secondary` / `on-secondary` | `bg-secondary`, `text-on-secondary` | Live/success accent (e.g. `live` pill, rail hover) |
| `danger` / `on-danger` | `bg-danger`, `text-on-danger` | Destructive buttons, error alerts, remove-file button |
| `warning` | `text-warning` | Unsent draft preview in `DraftLine` (`ui_primitives.jsx:138`) |
| `border` / `outline` | `border-border`, `ring-border`, `border-outline` | Hairline dividers and container outlines |

### Opacity Modifiers & Custom Arbitrary Colors
- **`/15`, `/20`, `/30`, `/40`, `/45`, `/50`, `/60`, `/65`, `/80`, `/85`, `/90`, `/95`**: Tailwind's slash syntax sets alpha transparency on any color token (e.g., `bg-primary/15`, `ring-danger/30`, `bg-surface/85`).
- **`bg-[#43b581]`, `bg-[#faa61a]`, `bg-[#f04747]`**: Arbitrary hex values for Discord-style presence dots (`chatUtils.jsx:20`).

### Custom Font & Animation Tokens (`chat.css:77-84`)
- `font-sans` (`Inter`), `font-mono` (`JetBrains Mono` — used in `Badge`, `Pill`, `CodeBlock`, character counter).
- `text-2xs`: Custom `11px` font size with `1rem` line-height (`--text-2xs` in `chat.css:79-80`).
- `animate-pulse-dot`: Custom `@keyframes pulse-dot` animation on the live connection status dot (`stage.jsx:47`).

---

## 2. Layout: Flexbox & Grid

### Flexbox
| Class | Job |
| :--- | :--- |
| `flex` / `inline-flex` | Block-level or inline flex container |
| `flex-col` | Stack children vertically (sidebars, main stage, message area + composer) |
| `flex-1` | Grow to fill remaining space (`min-w-0 flex-1` is used everywhere so text truncation works inside flex rows!) |
| `flex-none` / `shrink-0` | Prevent an item (rail, sidebars, headers, avatars, badges) from shrinking or growing |
| `flex-wrap` | Allow items (reaction pills, pending files, composer toolbar) to wrap onto multiple lines |
| `items-center` / `items-baseline` / `items-end` | Cross-axis alignment (`items-baseline` aligns author name + timestamp in `stage.jsx:150`) |
| `justify-between` / `justify-end` / `justify-center` | Main-axis spacing (header left/right, modal footer buttons, centered tabs) |
| `gap-0.5` .. `gap-4` | Consistent spacing between flex/grid children |

### CSS Grid
| Class | Job |
| :--- | :--- |
| `grid` / `inline-grid` | Grid container |
| `place-items-center` | Shorthand for `align-items: center; justify-content: center;` — centers icons in `IconButton`, `CollectiveRail`, `Modal` backdrop |
| `justify-items-center` | Centers children horizontally in `EmptyState` (`ui_primitives.jsx:78`) |
| `grid-cols-8` | 8-column emoji grid in `EmojiPicker.jsx:28` |

---

## 3. Sizing & Spacing

| Class | Job |
| :--- | :--- |
| `h-full` / `min-h-full` / `min-h-0` | Fill parent height; `min-h-0` is **critical** on flex parents (`LiveStudyRoom.jsx:515-516, 549`) so inner `overflow-y-auto` lists scroll instead of overflowing the viewport |
| `min-w-0` | **Critical** on flex children so `truncate` (`text-overflow: ellipsis`) actually triggers instead of pushing the container wider |
| `w-full` / `max-w-sm` / `max-w-xl` / `max-w-4xl` / `max-w-full` | Width constraints (`Modal` switches between `max-w-sm` and `max-w-4xl`) |
| `w-18` / `w-64` / `w-72` / `w-44` / `w-24` | Fixed widths (`w-18` = `4.5rem` rail, `w-64` = `16rem` channels, `w-72` = `18rem` roster) |
| `size-*` (`size-1`, `size-1.5`, `size-2.5`, `size-4`, `size-5`, `size-8`, `size-10`, `size-12`, `size-16`) | Sets both `width` and `height` simultaneously (square buttons, avatars, dots) |
| `h-1`, `h-1.5`, `h-6`, `h-8`, `h-9`, `h-12`, `h-14`, `h-16`, `h-20`, `h-full` | Explicit heights (bars, headers `h-14`, profile banner `h-20`) |
| `min-h-12`, `min-h-20`, `max-h-48`, `max-h-60`, `max-h-64` | Min/max height bounds (`max-h-48` caps auto-growing composer textarea) |
| `max-h-[75dvh]`, `max-h-[calc(100dvh-1.5rem)]`, `max-w-[calc(100vw-1.5rem)]`, `max-w-[92%]`, `max-w-[86%]` | Arbitrary viewport-relative limits (`dvh` = dynamic viewport height for mobile browser bars) |
| `p-*`, `px-*`, `py-*`, `pt-*`, `pb-*`, `pr-*`, `pl-*` | Padding (`py-px` = `1px` vertical padding in `Pill` & inline `<code>`) |
| `pb-[max(.75rem,env(safe-area-inset-bottom))]` | Respects iOS notch/home-indicator safe area at the bottom of `Composer` (`stage.jsx:366`) |
| `m-*`, `mt-*`, `mb-*`, `mx-*`, `my-*`, `ml-1`, `-mt-10`, `mt-auto` | Margins (`mt-auto` pushes Join/Create buttons to the bottom of `CollectiveRail`; `-mt-10` overlaps avatar onto `ProfileModal` banner) |
| `space-y-2` | Vertical gap between direct children (`ProfileModal` `<dl>` in `roster.jsx:92`) |

---

## 4. Positioning, Z-Index & Drawers

| Class | Job |
| :--- | :--- |
| `relative` | Establishes positioning context for `absolute` children (message hover toolbar, badges, emoji picker, drawers) |
| `absolute` / `fixed` | `absolute` positions relative to nearest `relative` ancestor; `fixed` positions relative to viewport (`Modal` backdrop, `toast`) |
| `inset-0` / `inset-2` / `inset-y-0` | Top/right/bottom/left shorthand (`inset-0` covers full area for scrim/backdrop; `inset-y-0` spans full height for slide-over drawers) |
| `top-11`, `top-1/2`, `top-full`, `-top-4`, `-top-1.5`, `bottom-3`, `bottom-full`, `-bottom-0.5`, `-bottom-1`, `left-0`, `left-1/2`, `right-0`, `right-2`, `right-3`, `-right-0.5`, `-right-1.5` | Exact edge offsets (negative values pull badges/toolbars slightly outside their parent box) |
| `-translate-x-1/2`, `-translate-y-1/2` | Centers an `absolute`/`fixed` element on its `left-1/2` or `top-1/2` anchor (`toast`, "Jump to latest" pill) |
| `translate-x-full`, `-translate-x-full` | Slides closed mobile drawers off-screen (`LiveStudyRoom.jsx:441-442`) |
| `z-10`, `z-20`, `z-30`, `z-40`, `z-50`, `-z-10` | Stacking layers: `-z-10` background image in `RoomCard`, `z-10` hover toolbar/jump pill, `z-20` drawer scrim, `z-30` drawers, `z-40` menus/dropzone, `z-50` modals/emoji picker/toast |
| `isolate` | Creates a new stacking context so `-z-10` children inside `RoomCard` stay above the card's own background (`sidebar.jsx:91`) |

---

## 5. Overflow, Scrolling & Containment

| Class | Job |
| :--- | :--- |
| `overflow-hidden` | Clips rounded corners (`RoomCard`, `CodeBlock`, shell) and hides off-screen drawers |
| `overflow-y-auto` / `overflow-x-auto` | Enables vertical scrolling (message list, sidebar, roster) or horizontal scrolling (code blocks) |
| `overscroll-contain` | Prevents scroll chaining so scrolling to the top/bottom of the chat log doesn't scroll the outer page (`stage.jsx:259`) |

---

## 6. Typography & Text Behavior

| Class | Job |
| :--- | :--- |
| `text-2xs`, `text-xs`, `text-sm`, `text-base`, `text-lg`, `text-2xl`, `text-4xl`, `text-[10px]`, `text-[13px]`, `text-[15px]` | Font sizes (`text-base sm:text-[15px]` prevents iOS Safari auto-zoom on `<input>`/`<textarea>` focus!) |
| `font-mono`, `font-medium`, `font-semibold`, `font-bold` | Font family & weights |
| `leading-tight`, `leading-5`, `leading-6` | Line height |
| `tracking-wider`, `uppercase` | Small caps section headings (`roster.jsx:53`, `sidebar.jsx:183`) |
| `truncate` | Single-line ellipsis (`overflow: hidden; text-overflow: ellipsis; white-space: nowrap`) |
| `line-clamp-3` | Truncates delete-confirmation preview after 3 lines (`LiveStudyRoom.jsx:614`) |
| `break-words` | Wraps long unbroken strings/URLs inside messages and headings |
| `whitespace-nowrap` / `whitespace-pre-wrap` | `nowrap` keeps timestamps/pills on one line; `pre-wrap` preserves newlines & spaces in chat messages (`stage.jsx:157`) |
| `text-left`, `text-center`, `text-right` | Text alignment |
| `underline`, `underline-offset-2` | Link & inline-action styling |

---

## 7. Borders, Rings, Backgrounds & Visual Effects

| Class | Job |
| :--- | :--- |
| `border`, `border-2`, `border-t`, `border-b`, `border-e`, `border-s`, `border-dashed`, `border-transparent` | Structural borders (`border-e`/`border-s` are logical start/end borders for RTL support!) |
| `rounded-md`, `rounded-lg`, `rounded-xl`, `rounded-t-xl`, `rounded-full` | Border radius (`rounded-full` -> `hover:rounded-xl` gives the Discord-style squircle morph on `CollectiveRail`) |
| `ring-1`, `ring-2`, `ring-4` | Box-shadow outlines that don't affect layout dimensions (active tabs/cards, avatar cutout `ring-4 ring-cont` in `ProfileModal`) |
| `shadow-2xl` | Deep drop shadow on drawers, main shell, and toast |
| `bg-cover`, `bg-center`, `object-cover`, `object-contain` | Image/background sizing (`object-contain` in lightbox modal prevents cropping; `object-cover` crops thumbnails cleanly) |
| `bg-linear-to-r`, `bg-linear-to-br`, `from-*`, `to-*` | Tailwind v4 gradient syntax (`RoomCard` fade overlay, `ProfilePanel` & `ProfileModal` banners) |
| `bg-transparent` | Transparent `<textarea>` inside styled `<form>` (`stage.jsx:385`) |
| `backdrop-blur-sm` | Frosted glass blur behind modals and drawer scrim (`LiveStudyRoom.jsx:594`, `ui_primitives.jsx:108`) |
| `accent-primary-c` | Colors native checkboxes, radio buttons, and range sliders (`sidebar.jsx:169,172`, `LiveStudyRoom.jsx:647`) |

---

## 8. States, Responsive Breakpoints & Interaction Variants

| Variant / Class | Job |
| :--- | :--- |
| `hover:*` | Mouse hover styles (`hover:bg-high`, `hover:underline`, `hover:brightness-110`) |
| `focus:*` / `focus-within:*` | `focus-within` styles a parent container when *any* child input/button inside it is focused (composer border glow in `stage.jsx:369`, keyboard-accessible hover toolbar in `stage.jsx:179`) |
| `disabled:*` / `enabled:*` | Conditional styles based on `[disabled]` attribute (`disabled:opacity-40`, `disabled:cursor-not-allowed`, `enabled:hover:text-text`) |
| `group` + `group-hover:*` / `group-focus-within:*` | Reveals child elements (timestamp, message toolbar, profile icon) when hovering/focusing the parent row |
| `group/row` + `group-hover/row:*` | **Named group** in `roster.jsx:55-57` so hovering a roster row reveals the kick button without colliding with the inner `MemberCard`'s own `group` |
| `sm:*` / `lg:*` | Responsive breakpoints (`>= 640px`, `>= 1024px`) for padding, button labels, and input font sizes |
| `pointer-coarse:hidden` / `pointer-coarse:opacity-100` | Media query for touchscreens (`pointer: coarse`): hides desktop keyboard hints (`stage.jsx:405`) and keeps action icons visible without hover (`roster.jsx:29,57`) |
| `pointer-events-none` / `pointer-events-auto` | Lets clicks pass through overlays/hidden toolbars (`pointer-events-none` on `toast`, drag-drop overlay, and hidden message toolbar) |
| `cursor-pointer`, `cursor-not-allowed`, `cursor-default` | Cursor feedback |
| `select-none`, `invisible`, `opacity-0`, `opacity-40`, `opacity-50`, `opacity-55`, `opacity-60`, `opacity-100` | Text selection lock, visibility (`invisible` removes closed drawers from tab order), and opacity states |

---

## 9. Transitions & Animations

| Class | Job |
| :--- | :--- |
| `transition` | Default transition (colors, opacity, shadow, transform) |
| `transition-all` | Animates `border-radius` + `background-color` together on `CollectiveRail` (`rounded-full` -> `rounded-xl`) |
| `transition-colors`, `transition-opacity`, `transition-transform`, `transition-[width]` | Targeted GPU-friendly transitions (message hover, drawer slide, upload progress bar width) |
| `animate-bounce` | Built-in bounce animation staggered via `style={{ animationDelay }}` for typing dots (`stage.jsx:293`) |
| `animate-pulse-dot` | Custom pulse animation for the live gateway indicator (`stage.jsx:47`) |
