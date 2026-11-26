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
 * Parses any time string (24-hour "HH:MM", or legacy 12-hour "HH:MM AM/PM")
 * into total minutes since midnight (0 - 1439).
 */
export function parseTimeToMinutes(timeStr?: string | null): number | null {
  if (!timeStr) return null;
  const match = timeStr.trim().match(/^(\d{1,2})(?::(\d{1,2}))?\s*(am|pm)?$/i);
  if (!match) return null;

  const [, hStr, mStr = "0", period] = match;
  let h = parseInt(hStr, 10);
  const m = parseInt(mStr, 10);
  if (m < 0 || m > 59) return null;

  if (period) {
    const isPm = period.toLowerCase() === "pm";
    if (h < 1 || h > 12) return null;
    if (isPm && h !== 12) h += 12;
    if (!isPm && h === 12) h = 0;
  } else if (h < 0 || h > 23) {
    return null;
  }
  return h * 60 + m;
}

/**
 * Format total minutes since midnight to 24-hour format "HH:MM" (no AM/PM).
 */
export function minutesToTimeStr(mins: number): string {
  const h24 = Math.floor(mins / 60) % 24;
  const m = mins % 60;
  return `${String(h24).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

/**
 * Normalizes user or API input into standard 24-hour "HH:MM" format.
 * Examples: "10:00 AM" -> "10:00", "2:30 PM" -> "14:30", "9:5" -> "09:05".
 */
export function normalizeTimeFormat(timeStr?: string | null): string | null {
  const mins = parseTimeToMinutes(timeStr);
  return mins !== null ? minutesToTimeStr(mins) : null;
}

/** Check if time string can be parsed into a valid time */
export function isValidTimeFormat(timeStr?: string | null): boolean {
  return parseTimeToMinutes(timeStr) !== null;
}

/** Parse duration (number or string like "90 mins", "1h 30m", "60", 60) into total minutes */
export function parseDurationToMinutes(dur?: number | string | null): number {
  if (dur === null || dur === undefined) return 60;
  if (typeof dur === "number") {
    return Number.isFinite(dur) && dur > 0 ? Math.round(dur) : 60;
  }
  const s = String(dur).trim().toLowerCase();
  const h = s.match(/(\d+)\s*h/);
  const m = s.match(/(\d+)\s*m/);
  if (h || m) {
    return (h ? parseInt(h[1], 10) * 60 : 0) + (m ? parseInt(m[1], 10) : 0);
  }
  const val = parseInt(s, 10);
  return Number.isFinite(val) && val > 0 ? val : 60;
}

/** Format duration into a concise human-readable label (e.g. 60 -> "1h", 90 -> "1h 30m", 45 -> "45 min") */
export function formatDuration(dur?: number | string | null): string {
  const mins = parseDurationToMinutes(dur);
  if (mins < 60) return `${mins} min`;
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return m === 0 ? `${h}h` : `${h}h ${m}m`;
}

/** Get today's local date as "YYYY-MM-DD" */
export function getTodayDateString(d: Date = new Date()): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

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
    return getTodayDateString(new Date(dateStr!.trim()));
  }
  return fallback || getTodayDateString();
}

/** Generate a future default 15-minute slot */
export function getDefaultFutureScheduleTime(baseDate: Date = new Date()): {
  date: string;
  startTime: string;
} {
  const next = new Date(baseDate);
  const remainder = next.getMinutes() % 15;
  next.setMinutes(next.getMinutes() + (15 - remainder), 0, 0);
  return {
    date: getTodayDateString(next),
    startTime: `${String(next.getHours()).padStart(2, "0")}:${String(next.getMinutes()).padStart(2, "0")}`,
  };
}

/** Parse date and time into a Date object */
export function parseEventDateTime(dateStr?: string | Date | null, timeStr?: string | null): Date | null {
  if (!dateStr || !timeStr) return null;
  const cleanDate = dateStr instanceof Date ? getTodayDateString(dateStr) : String(dateStr).split("T")[0];
  const mins = parseTimeToMinutes(timeStr);
  if (mins === null || !/^\d{4}-\d{2}-\d{2}$/.test(cleanDate)) return null;
  const [y, m, d] = cleanDate.split("-").map(Number);
  return new Date(y, m - 1, d, Math.floor(mins / 60), mins % 60);
}

/** Check if event start time has already passed */
export function isEventTimePassed(dateStr?: string | null, timeStr?: string | null, now: Date = new Date()): boolean {
  const eventStart = parseEventDateTime(dateStr, timeStr);
  return eventStart ? eventStart.getTime() < now.getTime() : false;
}

/** Dynamically compute status: upcoming, now (in progress), or finished */
export function getDynamicStatus(
  dateStr?: string | Date | null,
  timeStr?: string | null,
  durationInput?: number | string | null,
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
  duration: number | string,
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
