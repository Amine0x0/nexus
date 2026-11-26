# Schedule System Re-implementation & UserSeeder Audit Summary

**Date:** 2026-11-25  
**Scope:** Frontend (`schedulePage/schedule/*`, `dashboardPage/*`), Backend (`schedule-service`), Microservice (`UserSeeder`), Database Schema & Migrations (`schedule.schedules`).

---

## 1. Executive Summary

The schedule system has been re-implemented from the ground up to operate with **clean, strongly typed primitive data**:
* **Time**: Strictly 24-hour format (`HH:mm`, e.g. `17:30`, `09:15`).
* **Date**: Strictly ISO calendar format (`YYYY-MM-DD`, e.g. `2026-11-25`) from `<input type="date">`.
* **Duration**: Strictly integer minutes (e.g. `15`, `30`, `60`, `90`).
* **Tags (`#rust`, `#algorithms`, etc.)**: Completely removed from frontend views, modals, filters, backend DTOs, controllers, services, database schema, and UserSeeder queries.
* **Status**: Removed static status selection in modals. Status is 100% computed dynamically based on the current real-time clock relative to event start time and duration.
* **Strict Validation Principle**: All forgiving fallbacks and auto-sanitizers have been eliminated. If input is invalid, the UI/API immediately shows an error and blocks submission. If valid, it is passed directly to the backend.

---

## 2. Deep Dive: What was Missing & Changed in `UserSeeder`

The `UserSeeder` microservice (`services/UserSeeder/main.go`) powers cross-service user projection and serves the critical `/api/v1/dashboard` endpoint that drives the main dashboard and calendar widget. 

### Critical Issues Found & Fixed:

| Issue | Before (Problem) | After (Fix) | Why It Mattered |
| :--- | :--- | :--- | :--- |
| **1. Broken PostgreSQL Query (`tag` column)** | `SELECT jsonb_build_object(..., 'tag', s.tag, ...)` in `dashboardQuery` | Removed `'tag', s.tag` from line 997. | Because column `tag` was dropped from `schedule.schedules`, running the old query resulted in PostgreSQL error `column s.tag does not exist`, completely breaking `/api/v1/dashboard`. |
| **2. Duration Type Assertion Failure** | `duration, _ := schedule["duration"].(string)` | `duration := schedule["duration"]` passed to `dashboardDurationMinutes(val any)`. | In PostgreSQL, `duration` is now an `INTEGER`. Go's `json.Unmarshal` parses JSON numbers into `float64` inside `map[string]any`. The old code attempted a `.(string)` type assertion, which silently failed and set `duration` to `""`, forcing every task to default to 60 minutes. |
| **3. Bloated Regex & String Suffixes** | Compiled `dashboardDurationParts` regex and iterated over `[]string{" minutes", " minute", " mins", " min"}` and `"1h 30m"`. | Replaced with a fast type-switch in `dashboardDurationMinutes(val any)` handling `float64`, `int`, `int64`, and numeric strings. | Eliminated regex overhead, simplified the codebase, and improved performance. |
| **4. Redundant 12-Hour Time Parsing Loop** | Iterated through `[]string{"3:04 PM", "03:04 PM", "15:04"}`. | Strictly parses 24-hour `"15:04"` (with a single-digit hour normalizer for `"9:00"` $\rightarrow$ `"09:00"`). | Times are now exclusively 24-hour strings; eliminated AM/PM parsing loops. |
| **5. Unused `regexp` Import** | `"regexp"` imported at line 14. | Removed `"regexp"` import. | In Go, unused imports trigger compile-time errors. Removing the regex variable required removing the import to maintain clean compilation. |

---

## 3. Detailed Changes Across the Entire Stack

### A. Frontend Utilities (`scheduleUtils.ts`)
* **`parseTimeToMinutes`**:
  * *Before*: 43 lines with complex regexes, AM/PM period checks, and 12-hour math.
  * *After*: 6 lines strictly checking `^([01]\d|2[0-3]):[0-5]\d$`.
* **`parseDurationToMinutes`**:
  * *Before*: Regexes checking `"90 mins"`, `"1h 30m"`, etc.
  * *After*: Directly validates `Number.isInteger(n) && n >= 1 && n <= 1440`.
* **Removed `normalizeDateString`**:
  * Eliminated the hardcoded sanitizer that silently fell back to today's date when invalid data was entered.
* **`isValidDateString`**:
  * Strictly checks `YYYY-MM-DD` and verifies actual calendar validity (leap years, month lengths, 1970–2100).
* **Removed Dead Code**:
  * Removed `isEventTimePassed`.

### B. Frontend Modals (`NewEventModal.tsx` & `EditEventModal.tsx`)
* **Time Input**: Standardized `<select>` populated with 96 discrete 15-minute intervals in 24-hour format (`"00:00"` to `"23:45"`).
* **Date Input**: HTML5 `<input type="date">` validating `YYYY-MM-DD`. Removed auto-mutation on blur.
* **Duration Input**: `<input type="number" min={1} max={1440} step={5} placeholder="60">`. Added `durationError` state.
* **Submission Logic**: If date, time, or duration is invalid, an error is displayed and submission is blocked immediately. Valid input is passed directly to `onCreate` / `onUpdate`.

### C. Frontend Views
* **`ScheduleWeekGrid.tsx`**: Renders duration via `formatDuration(item.duration)` and time via 24-hour `normalizeTimeFormat`. Removed `getTagColor` and tag chips.
* **`ScheduleDayView.tsx`**: `HOURS` grid updated to 24-hour format (`00:00` to `23:00`). Removed inline regex parsing on each render pass; uses direct numeric minute calculation.
* **`ScheduleTaskList.tsx` & `detailsEventModal.tsx`**: Removed tag fields; updated time and duration display.
* **`listsheduler.tsx`** (Dashboard): Uses `formatDuration(item.duration)` instead of hardcoded `"60 Mins"`.

### D. Backend DTO (`create-schedule.dto.ts`)
* Added strict decorators:
  ```ts
  @Matches(/^\d{4}-\d{2}-\d{2}$/, { message: 'date must be in YYYY-MM-DD format (e.g. 2026-11-25)' })
  date: string;

  @Matches(/^([01]\d|2[0-3]):[0-5]\d$/, { message: 'startTime must be in 24-hour HH:MM format (e.g. 17:30)' })
  startTime: string;

  @Type(() => Number)
  @IsInt({ message: 'duration must be an integer number of minutes' })
  @Min(1, { message: 'duration must be between 1 and 1440 minutes' })
  @Max(1440, { message: 'duration must be between 1 and 1440 minutes' })
  duration: number;
  ```

### E. Backend Service (`schedule.service.ts`)
* `parseTimeToMinutes`: Strictly parses `HH:MM`.
* `parseDurationToMinutes`: Strictly validates integer minutes.
* `calculateDynamicStatus`: Direct date and time arithmetic without multiple regex branches.
* `create()` & `update()`: Removed the `0/0/0000` regex hack; strictly checks calendar dates and 24-hour time slots, throwing `BadRequestException` on invalid inputs.
* `importSchedules()`: Strict matching against `YYYY-MM-DD`, `HH:MM`, and integer duration.

### F. Database Schema & Migrations
1. **`prisma/schema/schedule/schema.prisma`**:
   * Removed `tag String?`.
   * Changed `duration String` to `duration Int`.
2. **Migrations**:
   * `prisma/migrations/schedule/20261125171000_remove_schedule_tag/migration.sql`: Drops column `tag`.
   * `prisma/migrations/schedule/20261125173500_duration_to_int/migration.sql`: Converts column `duration` to `INTEGER`.

---

## 4. Verification & Testing Guide

When you reset the volume and rebuild the containers with `make re` (or `make clean && make build && make up`), test the following:

1. **Creating an Event**:
   * Open the New Event modal.
   * Pick any 15-minute slot from the 24-hour dropdown (e.g. `14:30`).
   * Enter duration as a pure number (e.g. `45`).
   * Verify that no "Mins" text is needed and that the event saves with status dynamically calculated.
2. **Strict Validation**:
   * Try setting an invalid date or clearing duration.
   * Verify that inline validation errors trigger and block submission without accepting.
3. **Dashboard & Calendar Sync**:
   * Visit the Dashboard (`/dashboard`).
   * Verify that `/api/v1/dashboard` loads schedules correctly without SQL or type-assertion errors.
   * Verify that duration displays nicely (e.g. `45 min`, `1h`, `1h 30m`) and status badges (`Upcoming`, `In Progress`, `Finished`) update automatically with the clock.

---

## 5. Schedule Service Architectural Improvements

Following an audit of `services/schedule-service`, five key enhancements were implemented:

1. **Dynamic Real-Time Status Filter in `findAll`**:
   * *Before*: `where.status = status` filtered in PostgreSQL against the database column `status` (which defaults to `'upcoming'`), causing tasks that should dynamically evaluate to `'finished'` or `'now'` to be omitted when filtering.
   * *After*: Filter query relies entirely on dynamically computed status across all user tasks (`mapped.filter((item) => item.status === status)`).
2. **Unified Time Conflict Engine (`assertNoTimeConflict`)**:
   * *Before*: `create()` computed conflict suggestions (`nextAvailableTime` & `nextAvailableDate`), but `update()` had separate, partial conflict checking that lacked suggestion metadata and failed to inspect cross-midnight offsets.
   * *After*: Both `create()` and `update()` share a centralized `assertNoTimeConflict()` helper with full suggestion calculation and multi-task progression. In `update()`, the fresh dynamic status is returned in the response payload.
3. **Composite Database Index `@@index([userId, date])`**:
   * *Schema*: Added `@@index([userId, date])` to `prisma/schema/schedule/schema.prisma`.
   * *Migration*: Created migration `prisma/migrations/schedule/20261125211500_add_user_id_date_index/migration.sql` creating index `schedules_user_id_date_idx`. This optimizes time-conflict and range queries which look up schedules by `userId` and `date`.
4. **Resilient UserSeeder Sync with Network Timeout**:
   * *Before*: `fetch` to `candidateUrls` in `findUserByTag` lacked an abort timeout, risking request thread stalls if UserSeeder was unresponsive.
   * *After*: Added `{ signal: AbortSignal.timeout(1500) }` to safeguard schedule service responsiveness.
5. **Enforced DTO Whitelisting**:
   * In `services/schedule-service/src/main.ts`, configured `whitelist: true` in `ValidationPipe` to automatically strip unhandled properties from inbound payloads.

