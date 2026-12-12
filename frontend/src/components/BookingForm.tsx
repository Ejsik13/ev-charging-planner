import { AlertCircle, CheckCircle2, Loader2, PlugZap } from "lucide-react";
import { useState, type FormEvent } from "react";
import { useLanguage } from "../i18n/LanguageContext";
import type { Charger, CreateReservationPayload } from "../types/api";
import {
  getNextRoundedHour,
  toDateTimeLocalValue,
  translateError,
} from "../utils/formatters";

interface BookingFormProps {
  chargers: Charger[];
  submitting: boolean;
  initialStartTime?: string;
  initialDuration?: number;
  prefillNotice?: boolean;
  onSubmit: (payload: CreateReservationPayload) => Promise<unknown>;
}

export function BookingForm({
  chargers,
  submitting,
  initialStartTime,
  initialDuration,
  prefillNotice = false,
  onSubmit,
}: BookingFormProps) {
  const { t } = useLanguage();
  const [chargerId, setChargerId] = useState("");
  const [startTime, setStartTime] = useState(
    () => initialStartTime ?? toDateTimeLocalValue(getNextRoundedHour()),
  );
  const [durationHours, setDurationHours] = useState(() =>
    String(initialDuration ?? 2),
  );
  const [note, setNote] = useState("");
  const [formError, setFormError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const effectiveChargerId = chargerId || chargers[0]?.id || "";

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setSuccessMessage(null);

    const parsedDuration = Number(durationHours);
    if (
      !Number.isInteger(parsedDuration) ||
      parsedDuration < 1 ||
      parsedDuration > 6
    ) {
      setFormError(t.validationHoursRange);
      return;
    }

    const parsedDate = new Date(startTime);
    if (!effectiveChargerId || Number.isNaN(parsedDate.getTime())) {
      setFormError(t.validationRequiredFields);
      return;
    }

    if (parsedDate.getTime() < Date.now()) {
      setFormError(t.validationPastDate);
      return;
    }

    try {
      await onSubmit({
        chargerId: effectiveChargerId,
        startTime: parsedDate.toISOString(),
        durationHours: parsedDuration,
        note: note.trim() || undefined,
      });
      setNote("");
      setSuccessMessage(t.bookingSuccess);
    } catch (err) {
      setFormError(translateError(err, t));
    }
  };

  return (
    <div
      id="booking-form"
      className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900"
    >
      <div className="mb-4 flex items-center gap-2.5">
        <PlugZap className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
        <h3 className="text-lg font-bold text-slate-900 dark:text-white">
          {t.bookingFormTitle}
        </h3>
      </div>

      {prefillNotice && (
        <div className="mb-4 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs font-medium text-emerald-800 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-300">
          {t.prefilledFromOptimal}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label
            htmlFor="booking-charger"
            className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300"
          >
            {t.chargerLabel}
          </label>
          <select
            id="booking-charger"
            value={effectiveChargerId}
            disabled={submitting || chargers.length === 0}
            onChange={(e) => setChargerId(e.target.value)}
            className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 disabled:cursor-not-allowed disabled:opacity-60 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
          >
            {chargers.length === 0 ? (
              <option value="">{t.selectChargerPlaceholder}</option>
            ) : (
              chargers.map((charger) => (
                <option key={charger.id} value={charger.id}>
                  {charger.name} ({charger.code}) — {charger.powerKw} kW{" "}
                  {charger.connector} · {charger.location}
                </option>
              ))
            )}
          </select>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label
              htmlFor="booking-start"
              className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300"
            >
              {t.startDateTimeLabel}
            </label>
            <input
              id="booking-start"
              type="datetime-local"
              value={startTime}
              disabled={submitting}
              onChange={(e) => {
                setStartTime(e.target.value);
                setFormError(null);
              }}
              required
              className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 disabled:cursor-not-allowed disabled:opacity-60 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
            />
          </div>

          <div>
            <label
              htmlFor="booking-duration"
              className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300"
            >
              {t.durationLabel}
            </label>
            <select
              id="booking-duration"
              value={durationHours}
              disabled={submitting}
              onChange={(e) => setDurationHours(e.target.value)}
              className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 disabled:cursor-not-allowed disabled:opacity-60 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
            >
              {[1, 2, 3, 4, 5, 6].map((h) => (
                <option key={h} value={String(h)}>
                  {h} {t.hoursShort}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <label
            htmlFor="booking-note"
            className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300"
          >
            {t.noteLabel}
          </label>
          <input
            id="booking-note"
            type="text"
            maxLength={200}
            value={note}
            disabled={submitting}
            placeholder={t.notePlaceholder}
            onChange={(e) => setNote(e.target.value)}
            className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 disabled:cursor-not-allowed disabled:opacity-60 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
          />
        </div>

        {formError && (
          <div
            role="alert"
            className="flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-3 text-sm text-rose-800 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-200"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{formError}</span>
          </div>
        )}

        {successMessage && (
          <div
            role="status"
            className="flex items-center gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-3 text-sm text-emerald-800 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-200"
          >
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            <span>{successMessage}</span>
          </div>
        )}

        <button
          type="submit"
          disabled={submitting || chargers.length === 0}
          className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto"
        >
          {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
          {submitting ? t.creatingBookingBtn : t.createBookingBtn}
        </button>
      </form>
    </div>
  );
}
