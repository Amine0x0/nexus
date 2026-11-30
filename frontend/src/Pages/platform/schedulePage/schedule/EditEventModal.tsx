import React, { useState, useEffect } from "react";
import { useTranslation } from "react-i18next";
import type { ScheduleItem } from "../../../../api/platform/api";
import {
  findScheduleConflict,
  normalizeTimeFormat,
  isValidDateString,
  normalizeDateString,
  getDynamicStatus,
  parseDurationToMinutes,
  TIME_OPTIONS_15_MIN,
} from "./scheduleUtils";

interface ConflictInfo {
  message: string;
  nextAvailableTime: string;
  nextAvailableDate?: string;
  conflictsWith: string;
}

interface EditEventModalProps {
  isOpen: boolean;
  item: ScheduleItem | null;
  onClose: () => void;
  onUpdate: (id: string | number, updated: Partial<ScheduleItem>) => Promise<void>;
  existingItems?: ScheduleItem[];
}

export function EditEventModal({
  isOpen,
  item,
  onClose,
  onUpdate,
  existingItems = [],
}: EditEventModalProps) {
  const { t } = useTranslation();
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [startTime, setStartTime] = useState("10:00");
  const [duration, setDuration] = useState<number>(60);
  const [date, setDate] = useState(new Date().toISOString().split("T")[0]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [conflict, setConflict] = useState<ConflictInfo | null>(null);
  const [dateError, setDateError] = useState<string | null>(null);

  const timeOptions = TIME_OPTIONS_15_MIN.includes(startTime)
    ? TIME_OPTIONS_15_MIN
    : [...TIME_OPTIONS_15_MIN, startTime].sort();

  // Proactive real-time conflict check (excluding current item)
  useEffect(() => {
    if (!isOpen || !existingItems?.length || !item) {
      setConflict(null);
      return;
    }
    if (!isValidDateString(date)) {
      setConflict(null);
      return;
    }
    const normalized = normalizeTimeFormat(startTime);
    if (!normalized) return;
    const detected = findScheduleConflict(date, normalized, duration, existingItems, item.id);
    setConflict(detected);
  }, [isOpen, date, startTime, duration, existingItems, item]);

  useEffect(() => {
    if (item) {
      setTitle(item.title || item.name || "");
      setDescription(item.description || "");
      setStartTime(normalizeTimeFormat(item.start_time || item.startTime) || "10:00");
      setDuration(parseDurationToMinutes(item.duration));
      setDateError(null);
      if (item.date && isValidDateString(item.date)) {
        setDate(item.date.includes("T") ? item.date.split("T")[0] : item.date);
      } else {
        setDate(new Date().toISOString().split("T")[0]);
      }
    }
  }, [item]);

  if (!isOpen || !item) return null;

  const applyNextAvailable = () => {
    if (conflict?.nextAvailableTime) {
      setStartTime(conflict.nextAvailableTime);
      if (conflict.nextAvailableDate) {
        setDate(conflict.nextAvailableDate);
        setDateError(null);
      }
      setConflict(null);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;

    // Validate date (must not be empty, 0/0/0000, 0000-00-00, or invalid year)
    if (!isValidDateString(date)) {
      setDateError(t("schedule.newEventModal.dateFormatHelp"));
      return;
    }
    setDateError(null);
    const cleanDate = normalizeDateString(date);
    setDate(cleanDate);

    const normalizedTime = normalizeTimeFormat(startTime) || startTime;

    if (existingItems?.length && item) {
      const localConflict = findScheduleConflict(cleanDate, normalizedTime, duration, existingItems, item.id);
      if (localConflict) {
        setConflict(localConflict);
        return;
      }
    }

    // Auto-compute status based on event time:
    // - upcoming: current time < start time
    // - now (In Progress): start time <= current time <= start time + duration
    // - finished: current time > start time + duration
    const dynamic = getDynamicStatus(cleanDate, normalizedTime, duration);

    setIsSubmitting(true);
    setSubmitError(null);
    setConflict(null);
    try {
      await onUpdate(item.id, {
        title,
        name: title,
        description,
        start_time: normalizedTime,
        startTime: normalizedTime,
        duration: Number(duration) || 60,
        status: dynamic.status,
        date: cleanDate,
      });
      onClose();
    } catch (err: unknown) {
      if (err instanceof Error) {
        const raw = (err as { responseBody?: unknown }).responseBody;
        if (raw && typeof raw === "object") {
          const body = raw as { message?: string; nextAvailableTime?: string; nextAvailableDate?: string; conflictsWith?: string };
          if (body.nextAvailableTime) {
            setConflict({
              message: body.message || t("schedule.newEventModal.conflictTitle"),
              nextAvailableTime: body.nextAvailableTime,
              nextAvailableDate: body.nextAvailableDate,
              conflictsWith: body.conflictsWith || "another task",
            });
            return;
          }
        }
      }
      setSubmitError(err instanceof Error ? err.message : t("schedule.editEventModal.errorUpdate"));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/70 backdrop-blur-sm animate-fadeIn">
      <div className="relative w-full max-w-lg rounded-2xl bg-surface-container-high border border-outline p-4 sm:p-6 max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between pb-4 border-b border-outline">
          <div className="flex items-center gap-2">
            <span className="material-symbols-outlined text-secondary text-2xl">edit_note</span>
            <h2 className="font-headline-md text-headline-md text-text-main">{t("schedule.editEventModal.title")}</h2>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-lg text-text-muted hover:text-text-main hover:bg-surface-bright transition-colors cursor-pointer"
          >
            <span className="material-symbols-outlined">close</span>
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          {submitError && <p role="alert" className="text-error">{submitError}</p>}
          <div>
            <label className="block font-label-md text-label-md text-text-muted mb-1">
              {t("schedule.newEventModal.eventTitle")}
            </label>
            <input
              required
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={t("schedule.newEventModal.eventTitlePlaceholder")}
              className="w-full px-3 py-2 rounded-lg bg-bg-input text-on-surface border border-outline focus:border-primary focus:ring-1 focus:ring-primary outline-none font-body-md text-body-md"
            />
          </div>

          <div>
            <label className="block font-label-md text-label-md text-text-muted mb-1">
              {t("schedule.newEventModal.description")}
            </label>
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder={t("schedule.newEventModal.descPlaceholder")}
              className="w-full px-3 py-2 rounded-lg bg-bg-input text-on-surface border border-outline focus:border-primary focus:ring-1 focus:ring-primary outline-none font-body-md text-body-md"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block font-label-md text-label-md text-text-muted mb-1">
                {t("schedule.newEventModal.date")}
              </label>
              <input
                required
                type="date"
                value={date}
                onChange={(e) => {
                  setDate(e.target.value);
                  setDateError(null);
                  setConflict(null);
                }}
                onBlur={() => {
                  if (!isValidDateString(date)) {
                    setDateError(t("schedule.newEventModal.dateFormatHelp"));
                  } else {
                    setDateError(null);
                    setDate(normalizeDateString(date));
                  }
                }}
                className={`w-full px-3 py-2 rounded-lg bg-bg-input text-on-surface border focus:ring-1 outline-none font-code-sm text-code-sm transition-colors ${
                  dateError
                    ? "border-error/60 focus:border-error focus:ring-error/30"
                    : "border-outline focus:border-primary"
                }`}
              />
              {dateError && (
                <p role="alert" className="text-error text-xs mt-1 font-medium animate-fadeIn">
                  {dateError}
                </p>
              )}
            </div>
            <div>
              <label className="block font-label-md text-label-md text-text-muted mb-1">
                {t("schedule.newEventModal.startTime", "Start Time")} (24h)
              </label>
              <select
                value={startTime}
                onChange={(e) => {
                  setStartTime(e.target.value);
                  setConflict(null);
                }}
                className={`w-full px-3 py-2 rounded-lg bg-bg-input text-on-surface border focus:ring-1 outline-none font-code-sm text-code-sm transition-colors cursor-pointer ${
                  conflict
                    ? "border-error/60 focus:border-error focus:ring-error/30"
                    : "border-outline focus:border-primary"
                }`}
              >
                {timeOptions.map((opt) => (
                  <option key={opt} value={opt} className="bg-surface-container text-on-surface">
                    {opt}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block font-label-md text-label-md text-text-muted mb-1">
                {t("schedule.newEventModal.duration", "Duration (minutes)")}
              </label>
              <input
                type="number"
                min={1}
                max={1440}
                step={5}
                value={duration || ""}
                onChange={(e) => {
                  const val = parseInt(e.target.value, 10);
                  setDuration(isNaN(val) ? 0 : val);
                  setConflict(null);
                }}
                placeholder="60"
                className="w-full px-3 py-2 rounded-lg bg-bg-input text-on-surface border border-outline focus:border-primary outline-none font-code-sm text-code-sm"
              />
            </div>
          </div>

          {/* Conflict warning banner */}
          {conflict && (
            <div className="rounded-xl border border-error/40 bg-error/10 p-3 flex flex-col gap-2 animate-fadeIn">
              <div className="flex items-start gap-2">
                <span className="material-symbols-outlined text-error text-base mt-0.5">schedule</span>
                <div>
                  <p className="font-label-md text-label-md text-error font-semibold">
                    {t("schedule.newEventModal.conflictTitle")}
                  </p>
                  <p className="font-body-sm text-body-sm text-text-muted mt-0.5">
                    {t("schedule.newEventModal.conflictWith")} <span className="text-text-main font-semibold">"{conflict.conflictsWith}"</span>.
                  </p>
                </div>
              </div>
              <div className="flex items-center justify-between rounded-lg bg-surface-container px-3 py-2 border border-outline">
                <span className="font-code-sm text-code-sm text-text-muted">
                  {t("schedule.newEventModal.nextAvailable")}&nbsp;
                  <span className="text-secondary font-bold">{conflict.nextAvailableTime}</span>
                </span>
                <button
                  type="button"
                  onClick={applyNextAvailable}
                  className="flex items-center gap-1 px-3 py-1 rounded-lg bg-secondary/20 text-secondary hover:bg-secondary/30 font-label-sm text-label-sm transition-colors cursor-pointer"
                >
                  <span className="material-symbols-outlined text-sm">auto_fix_high</span>
                  {t("schedule.newEventModal.useThisTime")}
                </button>
              </div>
            </div>
          )}

          <div className="flex items-center justify-end gap-3 pt-4 border-t border-outline">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-lg bg-surface-container hover:bg-surface-bright text-text-muted hover:text-text-main transition-colors font-label-md text-label-md"
            >
              {t("schedule.newEventModal.cancel")}
            </button>
            <button
              disabled={isSubmitting || !!conflict || !!dateError}
              type="submit"
              className={`flex items-center gap-2 px-5 py-2 rounded-lg font-semibold transition-all border border-outline active:scale-95 disabled:opacity-50 ${
                conflict || dateError
                  ? "bg-surface-container text-text-muted cursor-not-allowed"
                  : "bg-secondary text-on-secondary hover:bg-secondary/90 cursor-pointer"
              }`}
            >
              <span className="material-symbols-outlined text-sm">{conflict || dateError ? "block" : "save"}</span>
              <span>
                {isSubmitting
                  ? t("schedule.editEventModal.updating")
                  : conflict
                    ? t("schedule.newEventModal.slotTaken")
                    : dateError
                      ? t("schedule.newEventModal.invalidDate")
                      : t("schedule.editEventModal.updateTask")}
              </span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
