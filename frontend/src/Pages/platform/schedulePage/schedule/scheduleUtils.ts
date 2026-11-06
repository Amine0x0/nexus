import type { ScheduleItem } from "../../../../api/platform/api";

export type DynamicStatus = "upcoming" | "now" | "finished";

/** Strict regular expression matching "HH:MM (AM|PM)" or "H:MM (AM|PM)" */
export const STRICT_TIME_REGEX = /^(0?[1-9]|1[0-2]):[0-5][0-9]\s*(AM|PM)$/i;

/**
 * Validate that a date string is not empty, not "0/0/0000", "0000-00-00",
 * and represents a real calendar date with a valid year (1970–2100).
 */
export function isValidDateString(dateStr?: string | null): boolean {
  if (!dateStr || !dateStr.trim()) return false;
  const s = dateStr.trim();

  // Reject zero/empty patterns like 0/0/0000, 00/00/0000, 0000-00-00
  if (/^0+[\/\-]0+[\/\-]0+$/.test(s)) return false;

  // YYYY-MM-DD
  const ymdMatch = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
  if (ymdMatch) {
    const year = parseInt(ymdMatch[1], 10);
    const month = parseInt(ymdMatch[2], 10);
    const day = parseInt(ymdMatch[3], 10);
    if (year < 1970 || year > 2100 || month < 1 || month > 12 || day < 1 || day > 31) {
      return false;
    }
  }

  // MM/DD/YYYY or DD/MM/YYYY
  const slashMatch = s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
  if (slashMatch) {
    const p1 = parseInt(slashMatch[1], 10);
    const p2 = parseInt(slashMatch[2], 10);
    const year = parseInt(slashMatch[3], 10);
    if (year < 1970 || year > 2100 || p1 === 0 || p2 === 0) {
      return false;
    }
  }

  const d = new Date(s);
  const time = d.getTime();
  if (!Number.isFinite(time)) return false;
  const fullYear = d.getFullYear();
  if (fullYear < 1970 || fullYear > 2100) return false;

  return true;
}

/**
 * Normalizes a date into standard YYYY-MM-DD format.
 * If invalid or zero-date (e.g. 0/0/0000), returns fallback (defaults to today's date).
 */
export function normalizeDateString(dateStr?: string | null, fallback?: string): string {
  if (isValidDateString(dateStr)) {
    const s = dateStr!.trim();
    if (s.includes("T")) return s.split("T")[0];
    const ymdMatch = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
    if (ymdMatch) {
      const y = ymdMatch[1];
      const m = ymdMatch[2].padStart(2, "0");
      const d = ymdMatch[3].padStart(2, "0");
      return `${y}-${m}-${d}`;
    }
    const d = new Date(s);
    if (Number.isFinite(d.getTime())) {
      return d.toISOString().split("T")[0];
    }
  }
  return fallback || getTodayDateString();
}

/** Validate whether a time string strictly matches "HH:MM (AM|PM)" */
export function isValidTimeFormat(timeStr?: string | null): boolean {
  if (!timeStr) return false;
  return STRICT_TIME_REGEX.test(timeStr.trim());
}

/**
 * Normalizes user input into standard "HH:MM AM/PM" format.
 * Examples:
 * - "10:0 AM" -> "10:00 AM"
 * - "9:5 PM" -> "09:05 PM"
 * - "9:00 am" -> "09:00 AM"
 * - "14:30" -> "02:30 PM"
 * - "10 AM" -> "10:00 AM"
 * Returns null if the string cannot be parsed into a valid 12-hour time.
 */
export function normalizeTimeFormat(timeStr?: string | null): string | null {
  if (!timeStr) return null;
  const s = timeStr.trim();

  // 1. Flexible AM/PM match (handles single-digit minutes like "10:0 AM", "9:5 PM")
  const flexibleAmpm = s.match(/^(\d{1,2}):(\d{1,2})\s*(AM|PM)$/i);
  if (flexibleAmpm) {
    let h = parseInt(flexibleAmpm[1], 10);
    const m = parseInt(flexibleAmpm[2], 10);
    const period = flexibleAmpm[3].toUpperCase();
    if (h >= 1 && h <= 12 && m >= 0 && m <= 59) {
      return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")} ${period}`;
    }
  }

  // 2. Hour only with AM/PM (e.g. "10 AM", "2 PM")
  const hourOnlyAmpm = s.match(/^(\d{1,2})\s*(AM|PM)$/i);
  if (hourOnlyAmpm) {
    let h = parseInt(hourOnlyAmpm[1], 10);
    const period = hourOnlyAmpm[2].toUpperCase();
    if (h >= 1 && h <= 12) {
      return `${String(h).padStart(2, "0")}:00 ${period}`;
    }
  }

  // 3. 24-hour time (e.g. "14:30" or "9:30")
  const plainMatch = s.match(/^(\d{1,2}):(\d{1,2})$/);
  if (plainMatch) {
    const h24 = parseInt(plainMatch[1], 10);
    const m = parseInt(plainMatch[2], 10);
    if (h24 >= 0 && h24 <= 23 && m >= 0 && m <= 59) {
      const period = h24 >= 12 ? "PM" : "AM";
      const h12 = h24 === 0 ? 12 : h24 > 12 ? h24 - 12 : h24;
      return `${String(h12).padStart(2, "0")}:${String(m).padStart(2, "0")} ${period}`;
    }
  }

  // 4. Strict AM/PM check
  if (isValidTimeFormat(s)) {
    const match = s.match(STRICT_TIME_REGEX);
    if (match) {
      const h = String(parseInt(match[1], 10)).padStart(2, "0");
      const m = match[2];
      const period = match[3].toUpperCase();
      return `${h}:${m} ${period}`;
    }
  }

  return null;
}

/** Parse a time string like "10:00 AM", "2:30 PM", or "14:30" into total minutes since midnight. */
export function parseTimeToMinutes(timeStr?: string | null): number | null {
  if (!timeStr) return null;
  const normalized = normalizeTimeFormat(timeStr);
  const s = (normalized || timeStr).trim().toUpperCase();
  const ampmMatch = s.match(/^(\d{1,2}):(\d{2})\s*(AM|PM)$/);
  if (ampmMatch) {
    let h = parseInt(ampmMatch[1], 10);
    const m = parseInt(ampmMatch[2], 10);
    const period = ampmMatch[3];
    if (h < 1 || h > 12 || m > 59) return null;
    if (period === "AM" && h === 12) h = 0;
    if (period === "PM" && h !== 12) h += 12;
    return h * 60 + m;
  }
  const plainMatch = s.match(/^(\d{1,2}):(\d{2})$/);
  if (plainMatch) {
    const h = parseInt(plainMatch[1], 10);
    const m = parseInt(plainMatch[2], 10);
    return h <= 23 && m <= 59 ? h * 60 + m : null;
  }
  return null;
}

/** Parse duration strings like "90 Mins", "60 min", "1h 30m", "90" into minutes. */
export function parseDurationToMinutes(durStr?: string | null): number {
  if (!durStr) return 60;
  const s = durStr.trim().toLowerCase();
  const hoursMatch = s.match(/(\d+)\s*(?:h|hr|hrs|hour|hours)/);
  const minsMatch = s.match(/(\d+)\s*(?:m|min|mins|minute|minutes)/);
  if (hoursMatch || minsMatch) {
    const h = hoursMatch ? parseInt(hoursMatch[1], 10) : 0;
    const m = minsMatch ? parseInt(minsMatch[1], 10) : 0;
    return h * 60 + m;
  }
  const plain = s.match(/^(\d+)$/);
  if (plain) return parseInt(plain[1], 10);
  return 60;
}

/** Format total minutes since midnight back to "HH:MM AM/PM". */
export function minutesToTimeStr(mins: number): string {
  const h24 = Math.floor(mins / 60) % 24;
  const m = mins % 60;
  const period = h24 >= 12 ? "PM" : "AM";
  const h12 = h24 === 0 ? 12 : h24 > 12 ? h24 - 12 : h24;
  return `${String(h12).padStart(2, "0")}:${String(m).padStart(2, "0")} ${period}`;
}

export interface ScheduleConflictResult {
  hasConflict: boolean;
  message: string;
  conflictsWith: string;
  nextAvailableTime: string;
  nextAvailableDate?: string;
}

/** Check if a candidate date & time overlaps with any existing schedule item on that calendar day. */
export function findScheduleConflict(
  targetDate: string,
  startTime: string,
  duration: string,
  existingItems: ScheduleItem[],
  excludeId?: string | number
): ScheduleConflictResult | null {
  const newStart = parseTimeToMinutes(startTime);
  const newDur = parseDurationToMinutes(duration);
  if (newStart === null || newDur <= 0) return null;
  const newEnd = newStart + newDur;

  const targetDateKey = targetDate.includes("T") ? targetDate.split("T")[0] : targetDate;

  // Filter tasks on the same calendar day (excluding current item if editing)
  const sameDayTasks = existingItems.filter((item) => {
    if (excludeId !== undefined && String(item.id) === String(excludeId)) return false;
    const itemDateKey = item.date ? (item.date.includes("T") ? item.date.split("T")[0] : item.date) : "";
    return itemDateKey === targetDateKey;
  });

  for (const existing of sameDayTasks) {
    const exStart = parseTimeToMinutes(existing.start_time || existing.startTime);
    const exDur = parseDurationToMinutes(existing.duration);
    if (exStart === null) continue;
    const exEnd = exStart + exDur;

    const overlaps = newStart < exEnd && newEnd > exStart;
    if (overlaps) {
      // Find the next free time slot on that day
      let nextFreeMinute = exEnd;
      const sorted = sameDayTasks
        .map((t) => ({
          title: t.title || t.name || "Task",
          start: parseTimeToMinutes(t.start_time || t.startTime),
          dur: parseDurationToMinutes(t.duration),
        }))
        .filter((t): t is { title: string; start: number; dur: number } => t.start !== null)
        .sort((a, b) => a.start - b.start);

      for (const t of sorted) {
        const tEnd = t.start + t.dur;
        if (t.start < nextFreeMinute + newDur && tEnd > nextFreeMinute) {
          nextFreeMinute = tEnd;
        }
      }

      const conflictTime = minutesToTimeStr(exStart);
      const nextAvailable = minutesToTimeStr(nextFreeMinute % 1440);

      return {
        hasConflict: true,
        message: `Time slot ${startTime} conflicts with "${existing.title || existing.name}" starting at ${conflictTime}.`,
        nextAvailableTime: nextAvailable,
        conflictsWith: existing.title || existing.name || "Existing task",
      };
    }
  }

  return null;
}

/** Get today's local date as "YYYY-MM-DD". */
export function getTodayDateString(baseDate: Date = new Date()): string {
  const y = baseDate.getFullYear();
  const m = String(baseDate.getMonth() + 1).padStart(2, "0");
  const d = String(baseDate.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

/** Generate a future default date & start time (rounded up to the next 30 or 60 minute block). */
export function getDefaultFutureScheduleTime(baseDate: Date = new Date()): {
  date: string;
  startTime: string;
} {
  const next = new Date(baseDate);
  const mins = baseDate.getMinutes();
  if (mins < 30) {
    next.setMinutes(30, 0, 0);
  } else {
    next.setHours(next.getHours() + 1, 0, 0, 0);
  }

  const date = getTodayDateString(next);

  let h = next.getHours();
  const m = next.getMinutes();
  const period = h >= 12 ? "PM" : "AM";
  h = h % 12 || 12;
  const startTime = `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")} ${period}`;

  return { date, startTime };
}

/** Parse date and time into a Date object representing the event start. */
export function parseEventDateTime(
  dateStr?: string | Date | null,
  timeStr?: string | null
): Date | null {
  if (!dateStr || !timeStr) return null;
  const rawStr = dateStr instanceof Date ? dateStr.toISOString() : String(dateStr);
  if (!isValidDateString(rawStr)) return null;
  const cleanDate = rawStr.includes("T") ? rawStr.split("T")[0] : rawStr;
  const parts = cleanDate.split("-").map(Number);
  if (parts.length !== 3 || parts.some(isNaN)) return null;

  const [year, month, day] = parts;
  const startMins = parseTimeToMinutes(timeStr);
  if (startMins === null) return null;

  const startHours = Math.floor(startMins / 60);
  const startMinutes = startMins % 60;
  return new Date(year, month - 1, day, startHours, startMinutes, 0, 0);
}

/** Check if the scheduled date and start time has already passed compared to now. */
export function isEventTimePassed(
  dateStr?: string | null,
  timeStr?: string | null,
  now: Date = new Date()
): boolean {
  const eventStart = parseEventDateTime(dateStr, timeStr);
  if (!eventStart) return false;
  return eventStart.getTime() < now.getTime();
}

/**
 * Dynamically compute the status and badge label based on time:
 * - Upcoming: before the start time
 * - In Progress (now): within the range of duration
 * - Finished: exceeds duration
 */
export function getDynamicStatus(
  dateStr?: string | Date | null,
  timeStr?: string | null,
  durationStr?: string | null,
  now: Date = new Date()
): { status: DynamicStatus; badge_label: string } {
  const eventStart = parseEventDateTime(dateStr, timeStr);
  if (!eventStart) {
    return { status: "upcoming", badge_label: "Upcoming" };
  }

  const durMins = parseDurationToMinutes(durationStr);
  const startMs = eventStart.getTime();
  const endMs = startMs + durMins * 60 * 1000;
  const nowMs = now.getTime();

  if (nowMs < startMs) {
    return { status: "upcoming", badge_label: "Upcoming" };
  }
  if (nowMs <= endMs) {
    return { status: "now", badge_label: "In Progress" };
  }
  return { status: "finished", badge_label: "Finished" };
}

/** Apply dynamic status & badge_label to a ScheduleItem based on current time. */
export function applyDynamicStatus<T extends ScheduleItem>(
  item: T,
  now: Date = new Date()
): T {
  const { status, badge_label } = getDynamicStatus(
    item.date,
    item.start_time || item.startTime,
    item.duration,
    now
  );
  return {
    ...item,
    status,
    badge_label,
  };
}

