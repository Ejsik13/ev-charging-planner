import {
  AlertCircle,
  Calendar,
  Download,
  Loader2,
  MapPin,
  XCircle,
} from "lucide-react";
import { useMemo, useState } from "react";
import { useLanguage } from "../i18n/LanguageContext";
import type { Charger, Reservation } from "../types/api";
import {
  buildReservationsCsv,
  buildReservationsIcs,
  downloadTextFile,
} from "../utils/exporters";
import { formatDateTime, translateError } from "../utils/formatters";

interface ReservationListProps {
  chargers: Charger[];
  reservations: Reservation[];
  cancellingId: string | null;
  onCancel: (id: string) => Promise<unknown>;
}

export function ReservationList({
  chargers,
  reservations,
  cancellingId,
  onCancel,
}: ReservationListProps) {
  const { locale, t } = useLanguage();
  const [selectedChargerId, setSelectedChargerId] = useState("ALL");
  const [showCancelled, setShowCancelled] = useState(false);
  const [cancelError, setCancelError] = useState<string | null>(null);

  const filtered = useMemo(() => {
    return reservations.filter((item) => {
      if (selectedChargerId !== "ALL" && item.chargerId !== selectedChargerId) {
        return false;
      }
      if (!showCancelled && item.status === "CANCELLED") {
        return false;
      }
      return true;
    });
  }, [reservations, selectedChargerId, showCancelled]);

  const activeCount = useMemo(
    () => filtered.filter((item) => item.status === "ACTIVE").length,
    [filtered],
  );

  const handleCancel = async (id: string) => {
    setCancelError(null);
    try {
      await onCancel(id);
    } catch (err) {
      setCancelError(translateError(err, t));
    }
  };

  const handleExportCsv = () => {
    const csv = buildReservationsCsv(filtered);
    downloadTextFile(csv, "ev-reservations.csv", "text/csv;charset=utf-8");
  };

  const handleExportIcs = () => {
    const ics = buildReservationsIcs(filtered);
    downloadTextFile(ics, "ev-reservations.ics", "text/calendar;charset=utf-8");
  };

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h3 className="text-lg font-bold text-slate-900 dark:text-white">
          {t.reservationsListTitle} ({filtered.length})
        </h3>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={filtered.length === 0}
            onClick={handleExportCsv}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-50 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            <Download className="h-3.5 w-3.5" />
            {t.exportCsv}
          </button>

          <button
            type="button"
            disabled={activeCount === 0}
            onClick={handleExportIcs}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-50 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            <Calendar className="h-3.5 w-3.5" />
            {t.exportIcs}
          </button>
        </div>
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-3">
        <select
          aria-label={t.chargerLabel}
          value={selectedChargerId}
          onChange={(e) => setSelectedChargerId(e.target.value)}
          className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm text-slate-700 focus:border-emerald-500 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200"
        >
          <option value="ALL">{t.filterAllChargers}</option>
          {chargers.map((charger) => (
            <option key={charger.id} value={charger.id}>
              {charger.name} ({charger.code})
            </option>
          ))}
        </select>

        <label className="inline-flex cursor-pointer items-center gap-2 text-sm text-slate-600 dark:text-slate-300">
          <input
            type="checkbox"
            checked={showCancelled}
            onChange={(e) => setShowCancelled(e.target.checked)}
            className="h-4 w-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
          />
          {t.showCancelled}
        </label>
      </div>

      {cancelError && (
        <div
          role="alert"
          className="mt-4 flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-800 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-200"
        >
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{cancelError}</span>
        </div>
      )}

      {filtered.length === 0 ? (
        <p className="mt-6 rounded-xl border border-dashed border-slate-200 py-10 text-center text-sm text-slate-500 dark:border-slate-800 dark:text-slate-400">
          {t.noReservations}
        </p>
      ) : (
        <ul className="mt-4 space-y-3">
          {filtered.map((item) => {
            const isActive = item.status === "ACTIVE";
            const isCancelling = cancellingId === item.id;

            return (
              <li
                key={item.id}
                className={`flex flex-wrap items-center justify-between gap-4 rounded-xl border p-4 transition ${
                  isActive
                    ? "border-slate-200 bg-slate-50/70 dark:border-slate-800 dark:bg-slate-950/60"
                    : "border-slate-200/60 bg-slate-50/30 opacity-70 dark:border-slate-800/60 dark:bg-slate-950/20"
                }`}
              >
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-semibold text-slate-900 dark:text-white">
                      {item.charger.name}
                    </span>
                    <span className="rounded bg-slate-200 px-1.5 py-0.5 text-xs font-mono text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                      {item.charger.code}
                    </span>
                    <span
                      className={`rounded-full px-2 py-0.5 text-xs font-semibold ${
                        isActive
                          ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300"
                          : "bg-slate-200 text-slate-600 dark:bg-slate-800 dark:text-slate-400"
                      }`}
                    >
                      {isActive ? t.statusActive : t.statusCancelled}
                    </span>
                  </div>

                  <p className="text-sm font-medium text-slate-700 dark:text-slate-200">
                    {formatDateTime(item.startTime, locale)} →{" "}
                    {formatDateTime(item.endTime, locale)}
                  </p>

                  <p className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
                    <MapPin className="h-3.5 w-3.5 shrink-0" />
                    <span>
                      {item.charger.location} · {item.charger.powerKw} kW (
                      {item.charger.connector})
                    </span>
                  </p>

                  {item.note && (
                    <p className="text-xs italic text-slate-600 dark:text-slate-400">
                      “{item.note}”
                    </p>
                  )}
                </div>

                {isActive && (
                  <button
                    type="button"
                    disabled={isCancelling}
                    onClick={() => void handleCancel(item.id)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-rose-200 bg-white px-3 py-1.5 text-xs font-semibold text-rose-700 transition hover:bg-rose-50 disabled:cursor-not-allowed disabled:opacity-50 dark:border-rose-900/60 dark:bg-slate-900 dark:text-rose-300 dark:hover:bg-rose-950/50"
                  >
                    {isCancelling ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <XCircle className="h-3.5 w-3.5" />
                    )}
                    {isCancelling ? t.cancellingBtn : t.cancelBtn}
                  </button>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
