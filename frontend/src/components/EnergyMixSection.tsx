import { AlertTriangle, Leaf, RefreshCw, Sparkles } from "lucide-react";
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from "recharts";
import { useLanguage } from "../i18n/LanguageContext";
import type { DayMix, EnergyMixResponse, FuelType } from "../types/api";
import { FUEL_COLORS, translateError } from "../utils/formatters";

interface EnergyMixSectionProps {
  data: EnergyMixResponse | null;
  loading: boolean;
  error: unknown;
  onRetry: () => void;
}

function getRelativeDayLabel(
  index: number,
  labels: [string, string, string],
): string {
  if (index === 0) return labels[0];
  if (index === 1) return labels[1];
  if (index === 2) return labels[2];
  return "";
}

function findCleanestDate(days: DayMix[]): string | null {
  let best: DayMix | null = null;
  for (const day of days) {
    if (!day.hasData) continue;
    if (!best || day.cleanPercentage > best.cleanPercentage) {
      best = day;
    }
  }
  return best?.date ?? null;
}

export function EnergyMixSection({
  data,
  loading,
  error,
  onRetry,
}: EnergyMixSectionProps) {
  const { t } = useLanguage();

  const relativeLabels: [string, string, string] = [
    t.today,
    t.tomorrow,
    t.dayAfterTomorrow,
  ];

  const cleanestDate = data ? findCleanestDate(data.days) : null;

  return (
    <section id="energy-section" className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <Leaf className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
          <h2 className="text-xl font-bold text-slate-900 dark:text-white">
            {t.energySectionTitle}
          </h2>
        </div>

        <button
          type="button"
          onClick={onRetry}
          disabled={loading}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm font-medium text-slate-700 transition hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
        >
          <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
          {t.refresh}
        </button>
      </div>

      {loading && (
        <div
          className="grid gap-5 md:grid-cols-3"
          aria-busy="true"
          aria-label={t.loadingData}
        >
          {[0, 1, 2].map((item) => (
            <div
              key={item}
              className="animate-pulse rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900"
            >
              <div className="mb-3 h-5 w-36 rounded bg-slate-200 dark:bg-slate-800" />
              <div className="mb-5 h-8 w-24 rounded bg-slate-200 dark:bg-slate-800" />
              <div className="mx-auto my-4 h-44 w-44 rounded-full bg-slate-200 dark:bg-slate-800" />
              <div className="mt-4 space-y-2">
                <div className="h-3.5 w-full rounded bg-slate-200 dark:bg-slate-800" />
                <div className="h-3.5 w-4/5 rounded bg-slate-200 dark:bg-slate-800" />
              </div>
            </div>
          ))}
        </div>
      )}

      {!loading && error !== null && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-rose-200 bg-rose-50 p-4 text-rose-800 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-200"
        >
          <div className="flex items-center gap-3">
            <AlertTriangle className="h-5 w-5 shrink-0" />
            <p className="text-sm font-medium">{translateError(error, t)}</p>
          </div>
          <button
            type="button"
            onClick={onRetry}
            className="rounded-lg bg-rose-600 px-3.5 py-1.5 text-sm font-medium text-white transition hover:bg-rose-700"
          >
            {t.retry}
          </button>
        </div>
      )}

      {!loading && data && (
        <>
          {data.isPartial && (
            <div className="flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800 dark:border-amber-900/50 dark:bg-amber-950/30 dark:text-amber-200">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{t.partialDataNotice}</span>
            </div>
          )}

          <div className="grid gap-5 md:grid-cols-3">
            {data.days.map((day, idx) => {
              const isCleanest = cleanestDate === day.date;
              const chartData = (
                Object.entries(day.averages) as Array<
                  [FuelType, number | undefined]
                >
              )
                .filter(
                  (entry): entry is [FuelType, number] => (entry[1] ?? 0) > 0,
                )
                .sort((a, b) => b[1] - a[1])
                .map(([fuel, value]) => ({
                  fuel,
                  name: t.fuels[fuel],
                  value,
                  color: FUEL_COLORS[fuel],
                }));

              return (
                <article
                  key={day.date}
                  className={`flex flex-col rounded-2xl border bg-white p-5 shadow-sm transition dark:bg-slate-900 ${
                    isCleanest
                      ? "border-emerald-400 ring-1 ring-emerald-400/40 dark:border-emerald-500/70"
                      : "border-slate-200 dark:border-slate-800"
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="text-base font-bold text-slate-900 dark:text-white">
                        {getRelativeDayLabel(idx, relativeLabels)}
                      </h3>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        {day.date}
                      </p>
                    </div>

                    <div className="flex flex-wrap justify-end gap-1.5">
                      {isCleanest && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-semibold text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
                          <Sparkles className="h-3 w-3" />
                          {t.cleanestDayBadge}
                        </span>
                      )}
                      {day.isPartial && day.hasData && (
                        <span className="rounded-full bg-amber-100 px-2 py-0.5 text-xs font-medium text-amber-800 dark:bg-amber-950 dark:text-amber-300">
                          {t.partialDayBadge} ({day.intervalCount}/
                          {day.expectedIntervals})
                        </span>
                      )}
                    </div>
                  </div>

                  {!day.hasData ? (
                    <div className="flex flex-1 items-center justify-center py-16 text-center text-sm text-slate-500 dark:text-slate-400">
                      {t.noDayData}
                    </div>
                  ) : (
                    <>
                      <div className="mt-3 flex items-baseline justify-between rounded-xl bg-slate-50 px-3.5 py-2.5 dark:bg-slate-800/60">
                        <span className="text-xs font-medium text-slate-600 dark:text-slate-300">
                          {t.cleanEnergyLabel}
                        </span>
                        <span className="text-2xl font-bold text-emerald-600 dark:text-emerald-400">
                          {day.cleanPercentage.toFixed(1)}%
                        </span>
                      </div>

                      <div className="relative my-3 h-52 w-full">
                        <ResponsiveContainer width="100%" height="100%">
                          <PieChart>
                            <Pie
                              data={chartData}
                              dataKey="value"
                              nameKey="name"
                              innerRadius={54}
                              outerRadius={82}
                              paddingAngle={2}
                            >
                              {chartData.map((entry) => (
                                <Cell
                                  key={entry.fuel}
                                  fill={entry.color}
                                  stroke="none"
                                />
                              ))}
                            </Pie>
                            <Tooltip
                              formatter={(value) => [
                                `${Number(value ?? 0).toFixed(1)}%`,
                                "",
                              ]}
                            />
                          </PieChart>
                        </ResponsiveContainer>
                      </div>

                      <ul className="mt-auto grid grid-cols-2 gap-x-3 gap-y-1.5 border-t border-slate-100 pt-3 text-xs dark:border-slate-800">
                        {chartData.map((entry) => (
                          <li
                            key={entry.fuel}
                            className="flex items-center justify-between gap-1.5"
                          >
                            <span className="flex items-center gap-1.5 truncate text-slate-600 dark:text-slate-300">
                              <span
                                className="h-2.5 w-2.5 shrink-0 rounded-full"
                                style={{ backgroundColor: entry.color }}
                              />
                              <span className="truncate">{entry.name}</span>
                            </span>
                            <span className="font-semibold text-slate-900 dark:text-slate-100">
                              {entry.value.toFixed(1)}%
                            </span>
                          </li>
                        ))}
                      </ul>
                    </>
                  )}
                </article>
              );
            })}
          </div>
        </>
      )}
    </section>
  );
}
