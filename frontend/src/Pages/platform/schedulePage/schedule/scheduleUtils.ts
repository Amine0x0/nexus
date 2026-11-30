import type { ScheduleItem } from "../../../../api/platform/api";

export type DynamicStatus = "upcoming" | "now" | "finished";

export interface ScheduleConflictResult {
  hasConflict: boolean;
  message: string;
  conflictsWith: string;
  nextAvailableTime: string;
  nextAvailableDate?: string;
}

/** 15-minute interval options in 24-hour format: "00:00", "00:15", ..., "23:45" */
export const TIME_OPTIONS_15_MIN: string[] = Array.from({ length: 96 }, (_, i) => {
  const h = Math.floor(i / 4);
  const m = (i % 4) * 15;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
});

/**
 * Parses a 24-hour time string ("HH:MM") into total minutes since midnight (0 - 1439).
 */
export function parseTimeToMinutes(timeStr?: string | null): number | null {
  if (!timeStr) return null;
  const match = timeStr.trim().match(/^(\d{1,2}):(\d{2})$/);
  if (!match) return null;

  const h = parseInt(match[1], 10);
  const m = parseInt(match[2], 10);
  if (h < 0 || h > 23 || m < 0 || m > 59) return null;
  return h * 60 + m;
}

/**
 * Format total minutes since midnight to 24-hour format "HH:MM".
 */
export function minutesToTimeStr(mins: number): string {
  const h24 = Math.floor(mins / 60) % 24;
  const m = mins % 60;
  return `${String(h24).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

/**
 * Normalizes time input into standard 24-hour "HH:MM" format.
 */
export function normalizeTimeFormat(timeStr?: string | null): string | null {
  const mins = parseTimeToMinutes(timeStr);
  return mins !== null ? minutesToTimeStr(mins) : null;
}

/** Parse duration (number of minutes) into a valid integer */
export function parseDurationToMinutes(dur?: number | string | null): number {
  const val = Number(dur);
  return Number.isFinite(val) && val > 0 ? Math.round(val) : 60;
}

/** Format duration into a concise human-readable label (e.g. 60 -> "1h", 90 -> "1h 30m", 45 -> "45 min") */
export function formatDuration(dur?: number | null): string {
  const mins = parseDurationToMinutes(dur);
  if (mins < 60) return `${mins} min`;
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return m === 0 ? `${h}h` : `${h}h ${m}m`;
}

/** Format date as "YYYY-MM-DD" */
export function formatDateKey(d: Date = new Date()): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export const getTodayDateString = formatDateKey;

/** Validates if string represents a real date between years 1970 and 2100 */
export function isValidDateString(dateStr?: string | null): boolean {
  if (!dateStr?.trim()) return false;
  if (/^0+[\/\-]0+[\/\-]0+$/.test(dateStr.trim())) return false;
  const d = new Date(dateStr.trim());
  const yr = d.getFullYear();
  return Number.isFinite(d.getTime()) && yr >= 1970 && yr <= 2100;
}

/** Normalizes date into standard "YYYY-MM-DD" */
export function normalizeDateString(dateStr?: string | null, fallback?: string): string {
  if (isValidDateString(dateStr)) {
    const s = dateStr!.trim().split("T")[0];
    if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return s;
    return formatDateKey(new Date(dateStr!.trim()));
  }
  return fallback || formatDateKey();
}

/** Parse date and time into a Date object */
export function parseEventDateTime(dateStr?: string | Date | null, timeStr?: string | null): Date | null {
  if (!dateStr || !timeStr) return null;
  const cleanDate = dateStr instanceof Date ? formatDateKey(dateStr) : String(dateStr).split("T")[0];
  const mins = parseTimeToMinutes(timeStr);
  if (mins === null || !/^\d{4}-\d{2}-\d{2}$/.test(cleanDate)) return null;
  const [y, m, d] = cleanDate.split("-").map(Number);
  return new Date(y, m - 1, d, Math.floor(mins / 60), mins % 60);
}

/** Dynamically compute status: upcoming, now (in progress), or finished */
export function getDynamicStatus(
  dateStr?: string | Date | null,
  timeStr?: string | null,
  durationInput?: number | null,
  now: Date = new Date()
): { status: DynamicStatus; badge_label: string } {
  const start = parseEventDateTime(dateStr, timeStr);
  if (!start) return { status: "upcoming", badge_label: "Upcoming" };

  const startMs = start.getTime();
  const endMs = startMs + parseDurationToMinutes(durationInput) * 60000;
  const nowMs = now.getTime();

  if (nowMs < startMs) return { status: "upcoming", badge_label: "Upcoming" };
  if (nowMs <= endMs) return { status: "now", badge_label: "In Progress" };
  return { status: "finished", badge_label: "Finished" };
}

/** Apply dynamic status & badge_label to a ScheduleItem */
export function applyDynamicStatus<T extends ScheduleItem>(item: T, now: Date = new Date()): T {
  const { status, badge_label } = getDynamicStatus(
    item.date,
    item.start_time || item.startTime,
    item.duration,
    now
  );
  return { ...item, status, badge_label };
}

/** Check if a candidate date & time overlaps with existing items */
export function findScheduleConflict(
  targetDate: string,
  startTime: string,
  duration: number,
  existingItems: ScheduleItem[],
  excludeId?: string | number
): ScheduleConflictResult | null {
  const newStart = parseTimeToMinutes(startTime);
  const newDur = parseDurationToMinutes(duration);
  if (newStart === null || newDur <= 0) return null;
  const newEnd = newStart + newDur;
  const targetDateKey = targetDate.split("T")[0];

  const sameDayTasks = existingItems
    .filter((item) => {
      if (excludeId !== undefined && String(item.id) === String(excludeId)) return false;
      return (item.date ? item.date.split("T")[0] : "") === targetDateKey;
    })
    .map((t) => ({
      title: t.title || t.name || "Task",
      start: parseTimeToMinutes(t.start_time || t.startTime),
      dur: parseDurationToMinutes(t.duration),
    }))
    .filter((t): t is { title: string; start: number; dur: number } => t.start !== null)
    .sort((a, b) => a.start - b.start);

  for (const ex of sameDayTasks) {
    if (newStart < ex.start + ex.dur && newEnd > ex.start) {
      let nextFree = ex.start + ex.dur;
      // Round up to nearest 15-minute slot for the 15-min select dropdown
      nextFree = Math.ceil(nextFree / 15) * 15;

      for (const other of sameDayTasks) {
        if (other.start < nextFree + newDur && other.start + other.dur > nextFree) {
          nextFree = Math.ceil((other.start + other.dur) / 15) * 15;
        }
      }
      return {
        hasConflict: true,
        message: `Time slot ${startTime} conflicts with "${ex.title}" starting at ${minutesToTimeStr(ex.start)}.`,
        nextAvailableTime: minutesToTimeStr(nextFree % 1440),
        conflictsWith: ex.title,
      };
    }
  }
  return null;
}
