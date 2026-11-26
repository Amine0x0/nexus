# Schedule Module: 24-Hour Time Format & Optimization Updates

**Date:** 2026-11-25  
**Scope:** Frontend (`schedulePage/schedule/*`), Backend (`schedule-service`), and Database analysis.

---

## 1. Summary of Changes

### A. 24-Hour Format (`HH:MM`) & 15-Minute Interval Selector
* **Replaced Freeform Text Inputs with `<select>`**:
  * In `NewEventModal.tsx` and `EditEventModal.tsx`, the `startTime` text field (`placeholder="10:00 AM"`) was replaced with a clean, standardized `<select>` dropdown populated with 96 discrete 15-minute intervals: `"00:00"`, `"00:15"`, `"00:30"`, ..., `"23:45"`.
  * The date input remains standard `<input type="date">` ensuring consistent `YYYY-MM-DD` values without manual formatting errors.
* **No More AM / PM**:
  * Times are now exclusively stored, selected, and displayed in clean 24-hour format (`09:00`, `14:30`, `22:15`).
* **Conflict Suggestions Aligned to 15-Minute Slots**:
  * When a conflict is detected, `findScheduleConflict` automatically rounds the next available time slot up to the nearest 15-minute interval (`Math.ceil(nextFree / 15) * 15`), so the suggested time directly matches one of the select dropdown options.
* **Seamless Backwards-Compatibility**:
  * All views (`ScheduleWeekGrid.tsx`, `ScheduleDayView.tsx`, `ScheduleTaskList.tsx`, and `detailsEventModal.tsx`) now use `normalizeTimeFormat(...)` when rendering times. Any existing records in the database stored with legacy 12-hour AM/PM format (e.g., `"02:30 PM"`) automatically display in 24-hour format (`"14:30"`) without throwing errors.

---

### B. Massive Code Minimization in `scheduleUtils.ts` (Cut by ~50%)
* **Single-Pass Parser**:
  * Consolidated 4 separate regex passes into a single unified `parseTimeToMinutes` function.
  * Handles both 24-hour (`"14:30"`) and legacy 12-hour (`"02:30 PM"`, `"9:00 am"`) seamlessly.
* **Dead Code Elimination**:
  * Removed unneeded regexes (`STRICT_TIME_REGEX`) and redundant validation checks.
* **Simpler Day View Logic**:
  * In `ScheduleDayView.tsx`, replaced 24 repeated inline regex evaluations with direct numeric hour checks (`Math.floor(parseTimeToMinutes(...) / 60) === hourIndex`), significantly boosting rendering performance.

---

## 2. Backend, Schema, and Database Impact Analysis

### 1. Database Schema (`prisma/schema/schedule/schema.prisma`)
* **Current Column Definition**:
  ```prisma
  model Schedule {
    id        String   @id @default(cuid())
    ...
    startTime String
    ...
  }
  ```
* **Schema Migration Needed?** **NO.**
  * In PostgreSQL, `startTime` is stored as `VARCHAR` / `TEXT`.
  * Both `"14:15"` (5 characters) and `"02:15 PM"` (8 characters) fit into the same string column without altering the table structure or running a migration.
* **Existing Data Recommendation (Optional SQL Cleanup)**:
  * If you wish to migrate old historical database records from 12-hour AM/PM strings to 24-hour strings, run:
    ```sql
    UPDATE schedule.schedules
    SET "startTime" = to_char(to_timestamp("startTime", 'HH12:MI AM'), 'HH24:MI')
    WHERE "startTime" ILIKE '%AM%' OR "startTime" ILIKE '%PM%';
    ```

---

### 2. Backend Service (`services/schedule-service`)
* **`schedule.service.ts` Updated**:
  * Updated `minutesToTimeStr(mins)` in the backend from 12-hour AM/PM to 24-hour format `"HH:MM"`.
  * Conflict exception messages and `nextAvailableTime` returned in 409 errors will now be in 24-hour format (e.g., `"14:30"` instead of `"2:30 PM"`).
* **CSV / JSON Import Synergy**:
  * In `schedule.service.ts` line 663, the import validation was **already strictly enforcing** `^([01]\d|2[0-3]):[0-5]\d$` (24-hour `HH:MM`). Previously, creating events in the modal produced AM/PM strings that failed CSV re-import. Switching the modal to 24-hour `HH:MM` resolves this mismatch completely.
* **Go Microservice (`UserSeeder`)**:
  * `UserSeeder/main.go` line 1139 already parses `[]string{"3:04 PM", "03:04 PM", "15:04"}`. It natively handles `15:04` (24-hour time) without any changes required.

---

## 3. Files Modified

| File | Changes Made |
| :--- | :--- |
| `frontend/src/Pages/platform/schedulePage/schedule/scheduleUtils.ts` | Replaced bloat with single-pass 24-hour parser, added `TIME_OPTIONS_15_MIN` (96 intervals), rounded conflict suggestions to 15-min increments. |
| `frontend/src/Pages/platform/schedulePage/schedule/NewEventModal.tsx` | Swapped freeform text input for `<select>` with 15-min options, removed `timeError` state and manual regex normalization. |
| `frontend/src/Pages/platform/schedulePage/schedule/EditEventModal.tsx` | Swapped freeform text input for `<select>` with 15-min options, auto-normalizes loaded task time to 24-hour format. |
| `frontend/src/Pages/platform/schedulePage/schedule/ScheduleDayView.tsx` | Switched `HOURS` array to 24h (`"00:00"` to `"23:00"`), replaced hourly regex matching with fast `parseTimeToMinutes` lookups. |
| `frontend/src/Pages/platform/schedulePage/schedule/ScheduleWeekGrid.tsx` | Formatted event card start times using `normalizeTimeFormat` for consistent 24h presentation. |
| `frontend/src/Pages/platform/schedulePage/schedule/ScheduleTaskList.tsx` | Formatted task list item start times in 24-hour format. |
| `frontend/src/Pages/platform/schedulePage/schedule/detailsEventModal.tsx` | Formatted detailed modal start time in 24-hour format. |
| `services/schedule-service/src/schedule/schedule.service.ts` | Updated `minutesToTimeStr` to 24-hour `HH:MM` format for conflict error messages. |


---

## 4. Tag & Static Status Form Field Removal (Update: 2026-11-25)

### What Was Removed:
1. **Tags Removed from All Schedule Places**:
   * Removed tag selector dropdown (`#rust`, `#distributed-systems`, `#algorithms`, `#soc-security`, `#all`) from [NewEventModal.tsx](file:///home/hassan/Desktop/nexusCampusV-1/frontend/src/Pages/platform/schedulePage/schedule/NewEventModal.tsx) and [EditEventModal.tsx](file:///home/hassan/Desktop/nexusCampusV-1/frontend/src/Pages/platform/schedulePage/schedule/EditEventModal.tsx).
   * Removed tag filter buttons and tag filter chips from [welcome.tsx](file:///home/hassan/Desktop/nexusCampusV-1/frontend/src/Pages/platform/schedulePage/schedule/welcome.tsx).
   * Removed `activeTag` state and tag filtering logic from [schedule.tsx](file:///home/hassan/Desktop/nexusCampusV-1/frontend/src/Pages/platform/schedulePage/schedule.tsx).
   * Removed `getTagColor` and tag badges from [ScheduleWeekGrid.tsx](file:///home/hassan/Desktop/nexusCampusV-1/frontend/src/Pages/platform/schedulePage/schedule/ScheduleWeekGrid.tsx), [ScheduleDayView.tsx](file:///home/hassan/Desktop/nexusCampusV-1/frontend/src/Pages/platform/schedulePage/schedule/ScheduleDayView.tsx), [ScheduleTaskList.tsx](file:///home/hassan/Desktop/nexusCampusV-1/frontend/src/Pages/platform/schedulePage/schedule/ScheduleTaskList.tsx), and [detailsEventModal.tsx](file:///home/hassan/Desktop/nexusCampusV-1/frontend/src/Pages/platform/schedulePage/schedule/detailsEventModal.tsx).
2. **Static Status Selector Removed from Modals**:
   * Removed the initial status dropdown (`upcoming`, `now`, `finished`) from the Create and Edit event modals.
   * Status is strictly dynamic: computed automatically based on the scheduled date, start time, duration, and current real-time clock.


---

## 5. Backend & Database Tag Removal (Update: 2026-11-25)

### Database Changes:
1. **Prisma Schema (`prisma/schema/schedule/schema.prisma`)**:
   * Removed `tag String?` from the `Schedule` model.
2. **Migration (`prisma/migrations/schedule/20261125171000_remove_schedule_tag/migration.sql`)**:
   * Added migration script:
     ```sql
     -- AlterTable
     ALTER TABLE "schedule"."schedules" DROP COLUMN IF EXISTS "tag";
     ```
   * Applied automatically by the migrator on container boot (`prisma migrate deploy`).

### Backend Service Changes (`services/schedule-service`):
1. **DTO (`CreateScheduleDto`)**:
   * Removed `tag?: string` from validation.
2. **Controller (`ScheduleController`)**:
   * Removed `@Query('tag') tag?: string` parameter from `findAll`.
3. **Service (`ScheduleService`)**:
   * `create`: Removed `tag` from `prisma.schedule.create`.
   * `findAll`: Removed `where.tag` filtering.
   * `update`: Removed `updateScheduleDto.tag` handling.
   * `exportSchedules`: Removed `tag` column from CSV header (`name,description,date,startTime,duration`) and JSON body.
   * `importSchedules`: Removed `tag` validation, parsing, and insertion.
4. **Go Microservice (`UserSeeder`)**:
   * In [main.go](file:///home/hassan/Desktop/nexusCampusV-1/services/UserSeeder/main.go), removed `'tag', s.tag` from the JSON aggregation query so it won't fail when the column is dropped from PostgreSQL.
5. **Frontend API Client (`frontend/src/api/platform/api.ts`)**:
   * Removed `?tag=` query parameter construction in `ScheduleAPI.getAll`.

---

## 6. Duration Converted to Integer Minutes (Update: 2026-11-25)

### Why It Was Done:
* Previously, `duration` was stored and passed as arbitrary strings like `"60 Mins"`, `"90 mins"`, or `"1h 30m"`.
* This required repetitive and fragile regex parsing on both frontend and backend, caused validation edge cases, and forced users to type `"Mins"` manually in form inputs.
* Switching to integer minutes:
  * **Simplifies Validation**: DTO enforces `@IsInt() @Min(1) @Max(1440)` cleanly.
  * **Removes Input Friction**: Users enter plain numbers (e.g. `15`, `30`, `45`, `60`, `90`) in `<input type="number">` with 5-minute step increments, without typing `"Mins"`.
  * **Optimizes Database & Queries**: Stored natively as PostgreSQL `INTEGER`, eliminating string overhead and regex indexing.
  * **Separates Data from Presentation**: Database and APIs transfer raw integer minutes, while the UI displays human-friendly labels (e.g., `"1h"`, `"45 min"`, `"1h 30m"`) via a unified `formatDuration` helper.

### Changes Across the Stack:
1. **Prisma & Database**:
   * Updated [schema.prisma](file:///home/hassan/Desktop/nexusCampusV-1/prisma/schema/schedule/schema.prisma): `duration Int`.
   * Created migration [20261125173500_duration_to_int/migration.sql](file:///home/hassan/Desktop/nexusCampusV-1/prisma/migrations/schedule/20261125173500_duration_to_int/migration.sql):
     ```sql
     -- AlterTable
     ALTER TABLE "schedule"."schedules" 
     ALTER COLUMN "duration" TYPE INTEGER 
     USING (COALESCE(NULLIF(regexp_replace("duration", '[^0-9]', '', 'g'), '')::integer, 60));
     ```
2. **Backend Service (`services/schedule-service`)**:
   * [create-schedule.dto.ts](file:///home/hassan/Desktop/nexusCampusV-1/services/schedule-service/src/schedule/dto/create-schedule.dto.ts): Added `@Type(() => Number)`, `@IsInt()`, `@Min(1)`, `@Max(1440)` for `duration: number;`.
   * [schedule.service.ts](file:///home/hassan/Desktop/nexusCampusV-1/services/schedule-service/src/schedule/schedule.service.ts):
     * `parseDurationToMinutes`: fast-paths `number` inputs (`Math.round(dur)`), while retaining backwards-compatible string parsing for legacy payloads.
     * `calculateDynamicStatus`: accepts `durationInput?: number | string | null`.
     * `create` & `update`: directly saves `duration` as integer.
     * `ImportRow`: typed as `duration: number;`, persisting integer minutes directly.
     * `exportSchedules`: outputs integer duration.
3. **Backend Microservice (`services/UserSeeder`)**:
   * [main.go](file:///home/hassan/Desktop/nexusCampusV-1/services/UserSeeder/main.go): Updated `dashboardDurationMinutes(val any)` and `calculateDashboardScheduleStatus` to safely handle `float64` (JSON numeric unmarshal into `any`), `int`, `int64`, and legacy strings.
4. **Frontend API & Utilities**:
   * [api.ts](file:///home/hassan/Desktop/nexusCampusV-1/frontend/src/api/platform/api.ts): Updated `ScheduleItem` interface: `duration: number | string;`.
   * [scheduleUtils.ts](file:///home/hassan/Desktop/nexusCampusV-1/frontend/src/Pages/platform/schedulePage/schedule/scheduleUtils.ts):
     * Added `formatDuration(dur)`: outputs concise human-readable durations (`45 min`, `1h`, `1h 30m`).
     * `parseDurationToMinutes(dur)`: handles `number` and fallback strings.
     * `findScheduleConflict`: accepts `duration: number | string`.
5. **Frontend Modals & Views**:
   * [NewEventModal.tsx](file:///home/hassan/Desktop/nexusCampusV-1/frontend/src/Pages/platform/schedulePage/schedule/NewEventModal.tsx): Swapped text input for `<input type="number" min={1} max={1440} step={5}>`, duration state initialized to `60` (number), submits `duration: Number(duration) || 60`.
   * [EditEventModal.tsx](file:///home/hassan/Desktop/nexusCampusV-1/frontend/src/Pages/platform/schedulePage/schedule/EditEventModal.tsx): Auto-loads existing duration as integer minutes (`parseDurationToMinutes(item.duration)`), number input with 5-min step increments.
   * [ScheduleWeekGrid.tsx](file:///home/hassan/Desktop/nexusCampusV-1/frontend/src/Pages/platform/schedulePage/schedule/ScheduleWeekGrid.tsx), [ScheduleDayView.tsx](file:///home/hassan/Desktop/nexusCampusV-1/frontend/src/Pages/platform/schedulePage/schedule/ScheduleDayView.tsx), [detailsEventModal.tsx](file:///home/hassan/Desktop/nexusCampusV-1/frontend/src/Pages/platform/schedulePage/schedule/detailsEventModal.tsx), and [listsheduler.tsx](file:///home/hassan/Desktop/nexusCampusV-1/frontend/src/Pages/platform/dashboardPage/dashboard/mainsplit_components/listsheduler.tsx): Formatted duration rendering with `formatDuration(...)`.

