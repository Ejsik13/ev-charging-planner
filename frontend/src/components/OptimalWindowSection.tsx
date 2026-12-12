import {
  AlertCircle,
  CalendarPlus,
  Clock,
  Loader2,
  Sparkles,
} from "lucide-react";
import { useState, type FormEvent } from "react";
import { useLanguage } from "../i18n/LanguageContext";
import type { OptimalWindowResponse } from "../types/api";
import { formatDateTime, translateError } from "../utils/formatters";

interface OptimalWindowSectionProps {
  result: OptimalWindowResponse | null;
  loading: boolean;
  error: unknown;
  onCalculate: (hours: number) => Promise<void>;
  onBookWindow: (window: OptimalWindowResponse) => void;
}

const HOUR_OPTIONS = [1, 2, 3, 4, 5, 6] as const;

export function OptimalWindowSection({
  result,
  loading,
  error,
  onCalculate,
  onBookWindow,
}: OptimalWindowSectionProps) {
  const { locale, t } = useLanguage();
  const [hoursInput, setHoursInput] = useState("2");
  const [validationError, setValidationError] = useState<string | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const parsed = Number(hoursInput);
    if (!Number.isInteger(parsed) || parsed < 1 || parsed > 6) {
      setValidationError(t.validationHoursRange);
      return;
    }

    setValidationError(null);
    await onCalculate(parsed);
  };

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
      <div className="flex items-start gap-3">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300">
          <Clock className="h-5 w-5" />
        </div>
        <div>
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">
            {t.optimalTitle}
          </h2>
          <p className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">
            {t.optimalSubtitle}
          </p>
        </div>
      </div>

      <form
        onSubmit={handleSubmit}
        className="mt-5 flex flex-wrap items-end gap-4"
      >
        <div className="space-y-1.5">
          <label
            htmlFor="optimal-hours-input"
            className="block text-sm font-medium text-slate-700 dark:text-slate-300"
          >
            {t.durationLabel}
          </label>
          <div className="flex flex-wrap items-center gap-2">
            <input
              id="optimal-hours-input"
              type="number"
              min={1}
              max={6}
              step={1}
              value={hoursInput}
              disabled={loading}
              onChange={(e) => {
                setHoursInput(e.target.value);
                if (validationError) setValidationError(null);
              }}
              className="w-24 rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-900 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 disabled:cursor-not-allowed disabled:opacity-60 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
            />
            <div
              className="flex items-center gap-1"
              role="group"
              aria-label={t.durationLabel}
            >
              {HOUR_OPTIONS.map((hour) => {
                const active = hoursInput === String(hour);
                return (
                  <button
                    key={hour}
                    type="button"
                    disabled={loading}
                    onClick={() => {
                      setHoursInput(String(hour));
                      setValidationError(null);
                    }}
                    className={`rounded-lg px-2.5 py-2 text-xs font-semibold transition disabled:cursor-not-allowed disabled:opacity-50 ${
                      active
                        ? "bg-emerald-600 text-white"
                        : "bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
                    }`}
                  >
                    {hour}
                    {t.hoursShort}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        <button
          type="submit"
          disabled={loading}
          className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {loading && <Loader2 className="h-4 w-4 animate-spin" />}
          {loading ? t.calculatingBtn : t.calculateBtn}
        </button>
      </form>

      {validationError && (
        <p
          role="alert"
          className="mt-3 flex items-center gap-2 text-sm text-rose-600 dark:text-rose-400"
        >
          <AlertCircle className="h-4 w-4 shrink-0" />
          {validationError}
        </p>
      )}

      {error !== null && !loading && (
        <div
          role="alert"
          className="mt-4 flex items-center gap-2.5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-200"
        >
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{translateError(error, t)}</span>
        </div>
      )}

      {result && !loading && (
        <div className="mt-5 rounded-xl border border-emerald-200 bg-emerald-50/70 p-5 dark:border-emerald-900/60 dark:bg-emerald-950/30">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <Sparkles className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                {t.optimalResultTitle}
              </h3>
            </div>

            <button
              type="button"
              onClick={() => onBookWindow(result)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-slate-700 dark:bg-emerald-600 dark:hover:bg-emerald-500"
            >
              <CalendarPlus className="h-4 w-4" />
              {t.bookThisWindowBtn}
            </button>
          </div>

          <div className="mt-4 grid gap-3 sm:grid-cols-3">
            <div className="rounded-lg bg-white p-3 dark:bg-slate-900/80">
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {t.startLabel}
              </p>
              <p className="mt-0.5 text-sm font-semibold text-slate-900 dark:text-white">
                {formatDateTime(result.start, locale)}
              </p>
            </div>
            <div className="rounded-lg bg-white p-3 dark:bg-slate-900/80">
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {t.endLabel}
              </p>
              <p className="mt-0.5 text-sm font-semibold text-slate-900 dark:text-white">
                {formatDateTime(result.end, locale)}
              </p>
            </div>
            <div className="rounded-lg bg-white p-3 dark:bg-slate-900/80">
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {t.avgCleanLabel}
              </p>
              <p className="mt-0.5 text-lg font-bold text-emerald-600 dark:text-emerald-400">
                {result.cleanPercentage.toFixed(1)}%
              </p>
            </div>
          </div>

          {result.isPartialForecast && (
            <p className="mt-3 text-xs text-slate-600 dark:text-slate-400">
              {t.partialForecastHint}
            </p>
          )}
        </div>
      )}
    </section>
  );
}
