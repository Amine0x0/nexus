import type { ScheduleItem } from "../../../../api/platform/api";

export type DynamicStatus = "upcoming" | "now" | "finished";

/** Parse a time string like "10:00 AM", "2:30 PM", or "14:30" into total minutes since midnight. */
export function parseTimeToMinutes(timeStr?: string | null): number | null {
  if (!timeStr) return null;
  const s = timeStr.trim().toUpperCase();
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
  dateStr?: string | null,
  timeStr?: string | null
): Date | null {
  if (!dateStr || !timeStr) return null;
  const cleanDate = dateStr.includes("T") ? dateStr.split("T")[0] : dateStr;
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
  dateStr?: string | null,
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

