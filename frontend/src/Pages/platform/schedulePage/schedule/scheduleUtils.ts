import type { ScheduleItem } from "../../../../api/platform/api";

export type DynamicStatus = "upcoming" | "now" | "finished";

export const TIME_OPTIONS_15_MIN: string[] = Array.from({ length: 96 }, (_, i) => {
  const h = Math.floor(i / 4);
  const m = (i % 4) * 15;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
});

export function parseTimeToMinutes(timeStr?: string | null): number | null {
  if (!timeStr) return null;
  const match = timeStr.trim().match(/^(\d{1,2}):(\d{2})$/);
  if (!match) return null;

  const h = parseInt(match[1], 10);
  const m = parseInt(match[2], 10);
  if (h < 0 || h > 23 || m < 0 || m > 59) return null;
  return h * 60 + m;
}

export function minutesToTimeStr(mins: number): string {
  const h24 = Math.floor(mins / 60) % 24;
  const m = mins % 60;
  return `${String(h24).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

export function normalizeTimeFormat(timeStr?: string | null): string | null {
  const mins = parseTimeToMinutes(timeStr);
  return mins !== null ? minutesToTimeStr(mins) : null;
}

export function parseDurationToMinutes(dur?: number | string | null): number {
  const val = Number(dur);
  return Number.isFinite(val) && val > 0 ? Math.round(val) : 60;
}

export function formatDuration(dur?: number | null): string {
  const mins = parseDurationToMinutes(dur);
  if (mins < 60) return `${mins} min`;
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return m === 0 ? `${h}h` : `${h}h ${m}m`;
}

export function formatDateKey(d: Date = new Date()): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export const getTodayDateString = formatDateKey;

export function isValidDateString(dateStr?: string | null): boolean {
  if (!dateStr?.trim()) return false;
  if (/^0+[\/\-]0+[\/\-]0+$/.test(dateStr.trim())) return false;
  const d = new Date(dateStr.trim());
  const yr = d.getFullYear();
  return Number.isFinite(d.getTime()) && yr >= 1970 && yr <= 2100;
}

export function normalizeDateString(dateStr?: string | null, fallback?: string): string {
  if (isValidDateString(dateStr)) {
    const s = dateStr!.trim().split("T")[0];
    if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return s;
    return formatDateKey(new Date(dateStr!.trim()));
  }
  return fallback || formatDateKey();
}

export function parseEventDateTime(dateStr?: string | Date | null, timeStr?: string | null): Date | null {
  if (!dateStr || !timeStr) return null;
  const cleanDate = dateStr instanceof Date ? formatDateKey(dateStr) : String(dateStr).split("T")[0];
  const mins = parseTimeToMinutes(timeStr);
  if (mins === null || !/^\d{4}-\d{2}-\d{2}$/.test(cleanDate)) return null;
  const [y, m, d] = cleanDate.split("-").map(Number);
  return new Date(y, m - 1, d, Math.floor(mins / 60), mins % 60);
}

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

export function applyDynamicStatus<T extends ScheduleItem>(item: T, now: Date = new Date()): T {
  const { status, badge_label } = getDynamicStatus(
    item.date,
    item.start_time || item.startTime,
    item.duration,
    now
  );
  return { ...item, status, badge_label };
}
