import { CalendarDays, ChevronLeft, ChevronRight } from "lucide-react";
import { useMemo, useState } from "react";
import { useLanguage } from "../i18n/LanguageContext";
import type { Charger, Reservation } from "../types/api";
import { formatTimeOnly, toLocalDateKey } from "../utils/formatters";

interface ReservationCalendarProps {
  chargers: Charger[];
  reservations: Reservation[];
}

interface CalendarCell {
  date: Date;
  key: string;
  inCurrentMonth: boolean;
}

function buildMonthGrid(year: number, month: number): CalendarCell[] {
  const firstOfMonth = new Date(year, month, 1);
  // Convert Sunday=0..Saturday=6 into Monday=0..Sunday=6
  const startOffset = (firstOfMonth.getDay() + 6) % 7;
  const gridStart = new Date(year, month, 1 - startOffset);

  const cells: CalendarCell[] = [];
  for (let i = 0; i < 42; i++) {
    const cellDate = new Date(
      gridStart.getFullYear(),
      gridStart.getMonth(),
      gridStart.getDate() + i,
    );
    cells.push({
      date: cellDate,
      key: toLocalDateKey(cellDate),
      inCurrentMonth: cellDate.getMonth() === month,
    });
  }
  return cells;
}

function getCoveredDateKeys(startIso: string, endIso: string): string[] {
  const start = new Date(startIso);
  // Subtract 1ms so bookings ending exactly at 00:00 stay on the previous day
  const end = new Date(
    Math.max(start.getTime(), new Date(endIso).getTime() - 1),
  );

  const keys: string[] = [];
  const cursor = new Date(
    start.getFullYear(),
    start.getMonth(),
    start.getDate(),
  );
  const lastDay = new Date(end.getFullYear(), end.getMonth(), end.getDate());

  while (cursor <= lastDay) {
    keys.push(toLocalDateKey(cursor));
    cursor.setDate(cursor.getDate() + 1);
  }
  return keys;
}

export function ReservationCalendar({
  chargers,
  reservations,
}: ReservationCalendarProps) {
  const { locale, t } = useLanguage();
  const todayKey = toLocalDateKey(new Date());

  const [viewMonth, setViewMonth] = useState(() => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), 1);
  });
  const [selectedDayKey, setSelectedDayKey] = useState(todayKey);
  const [chargerFilter, setChargerFilter] = useState("ALL");

  const activeReservations = useMemo(() => {
    return reservations.filter((item) => {
      if (item.status !== "ACTIVE") return false;
      if (chargerFilter !== "ALL" && item.chargerId !== chargerFilter)
        return false;
      return true;
    });
  }, [reservations, chargerFilter]);

  const reservationsByDay = useMemo(() => {
    const map = new Map<string, Reservation[]>();
    for (const res of activeReservations) {
      for (const dayKey of getCoveredDateKeys(res.startTime, res.endTime)) {
        const list = map.get(dayKey);
        if (list) {
          list.push(res);
        } else {
          map.set(dayKey, [res]);
        }
      }
    }
    return map;
  }, [activeReservations]);

  const cells = useMemo(
    () => buildMonthGrid(viewMonth.getFullYear(), viewMonth.getMonth()),
    [viewMonth],
  );

  const monthTitle = new Intl.DateTimeFormat(locale, {
    month: "long",
    year: "numeric",
  }).format(viewMonth);

  const selectedDayBookings = reservationsByDay.get(selectedDayKey) ?? [];

  const goPrevMonth = () =>
    setViewMonth(
      (prev) => new Date(prev.getFullYear(), prev.getMonth() - 1, 1),
    );
  const goNextMonth = () =>
    setViewMonth(
      (prev) => new Date(prev.getFullYear(), prev.getMonth() + 1, 1),
    );
  const goToday = () => {
    const now = new Date();
    setViewMonth(new Date(now.getFullYear(), now.getMonth(), 1));
    setSelectedDayKey(toLocalDateKey(now));
  };

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex items-start gap-2.5">
          <CalendarDays className="mt-0.5 h-5 w-5 text-emerald-600 dark:text-emerald-400" />
          <div>
            <h3 className="text-lg font-bold text-slate-900 dark:text-white">
              {t.calendarTitle}
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {t.calendarSubtitle}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            aria-label={t.chargerLabel}
            value={chargerFilter}
            onChange={(e) => setChargerFilter(e.target.value)}
            className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 focus:border-emerald-500 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200"
          >
            <option value="ALL">{t.filterAllChargers}</option>
            {chargers.map((charger) => (
              <option key={charger.id} value={charger.id}>
                {charger.code} — {charger.name}
              </option>
            ))}
          </select>

          <div className="inline-flex items-center rounded-lg border border-slate-200 dark:border-slate-700">
            <button
              type="button"
              onClick={goPrevMonth}
              aria-label={t.prevMonth}
              className="p-1.5 text-slate-600 transition hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={goToday}
              className="border-x border-slate-200 px-2.5 py-1 text-xs font-semibold text-slate-700 transition hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              {t.todayBtn}
            </button>
            <button
              type="button"
              onClick={goNextMonth}
              aria-label={t.nextMonth}
              className="p-1.5 text-slate-600 transition hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>

      <p className="mt-4 text-sm font-semibold capitalize text-slate-800 dark:text-slate-200">
        {monthTitle}
      </p>

      <div className="mt-3 grid grid-cols-7 gap-1 text-center text-xs font-semibold text-slate-500 dark:text-slate-400">
        {t.weekdays.map((weekday) => (
          <div key={weekday} className="py-1.5">
            {weekday}
          </div>
        ))}
      </div>

      <div className="grid grid-cols-7 gap-1">
        {cells.map((cell) => {
          const dayItems = reservationsByDay.get(cell.key) ?? [];
          const isSelected = cell.key === selectedDayKey;
          const isToday = cell.key === todayKey;

          return (
            <button
              key={cell.key}
              type="button"
              onClick={() => setSelectedDayKey(cell.key)}
              className={`flex min-h-16 flex-col items-start rounded-lg border p-1.5 text-left transition sm:min-h-20 ${
                isSelected
                  ? "border-emerald-500 bg-emerald-50/70 dark:border-emerald-400 dark:bg-emerald-950/40"
                  : "border-slate-200/80 hover:border-slate-300 dark:border-slate-800 dark:hover:border-slate-700"
              } ${cell.inCurrentMonth ? "" : "opacity-40"}`}
            >
              <span
                className={`inline-flex h-6 w-6 items-center justify-center rounded-full text-xs font-semibold ${
                  isToday
                    ? "bg-emerald-600 text-white"
                    : "text-slate-700 dark:text-slate-200"
                }`}
              >
                {cell.date.getDate()}
              </span>

              <div className="mt-1 flex w-full flex-col gap-0.5 overflow-hidden">
                {dayItems.slice(0, 2).map((booking) => (
                  <span
                    key={`${cell.key}-${booking.id}`}
                    className="truncate rounded bg-emerald-100 px-1 py-0.5 text-[10px] font-medium text-emerald-900 dark:bg-emerald-900/60 dark:text-emerald-200"
                  >
                    {formatTimeOnly(booking.startTime, locale)}{" "}
                    {booking.charger.code}
                  </span>
                ))}
                {dayItems.length > 2 && (
                  <span className="px-1 text-[10px] font-medium text-slate-500 dark:text-slate-400">
                    +{dayItems.length - 2} {t.moreItems}
                  </span>
                )}
              </div>
            </button>
          );
        })}
      </div>

      <div className="mt-5 rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-950/60">
        <h4 className="text-sm font-bold text-slate-900 dark:text-white">
          {selectedDayKey} ({selectedDayBookings.length})
        </h4>

        {selectedDayBookings.length === 0 ? (
          <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
            {t.selectedDayEmpty}
          </p>
        ) : (
          <ul className="mt-2.5 space-y-2">
            {selectedDayBookings.map((booking) => (
              <li
                key={booking.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-white px-3 py-2 text-xs shadow-xs dark:bg-slate-900"
              >
                <div>
                  <span className="font-semibold text-slate-900 dark:text-white">
                    {booking.charger.name}
                  </span>{" "}
                  <span className="font-mono text-slate-500 dark:text-slate-400">
                    ({booking.charger.code})
                  </span>
                  {booking.note && (
                    <span className="ml-2 italic text-slate-500 dark:text-slate-400">
                      — {booking.note}
                    </span>
                  )}
                </div>
                <span className="font-semibold text-emerald-700 dark:text-emerald-400">
                  {formatTimeOnly(booking.startTime, locale)} –{" "}
                  {formatTimeOnly(booking.endTime, locale)}
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
