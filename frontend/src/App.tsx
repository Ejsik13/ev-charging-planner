import { AlertTriangle, PlugZap } from "lucide-react";
import { useState } from "react";
import { BookingForm } from "./components/BookingForm";
import { CleanEnergyTrendChart } from "./components/CleanEnergyTrendChart";
import { EnergyMixSection } from "./components/EnergyMixSection";
import { Header } from "./components/Header";
import { OptimalWindowSection } from "./components/OptimalWindowSection";
import { ReservationCalendar } from "./components/ReservationCalendar";
import { ReservationList } from "./components/ReservationList";
import { useEnergyMix } from "./hooks/useEnergyMix";
import { useOptimalWindow } from "./hooks/useOptimalWindow";
import { useReservations } from "./hooks/useReservations";
import { useLanguage } from "./i18n/LanguageContext";
import type { OptimalWindowResponse } from "./types/api";
import { toDateTimeLocalValue, translateError } from "./utils/formatters";

interface BookingPrefill {
  key: number;
  startTime: string;
  durationHours: number;
}

export function App() {
  const { t } = useLanguage();
  const energyMix = useEnergyMix();
  const optimalWindow = useOptimalWindow();
  const reservations = useReservations();
  const [prefill, setPrefill] = useState<BookingPrefill | null>(null);

  const handleBookOptimalWindow = (window: OptimalWindowResponse) => {
    setPrefill({
      key: Date.now(),
      startTime: toDateTimeLocalValue(new Date(window.start)),
      durationHours: window.durationHours,
    });

    const el = document.getElementById("booking-form");
    el?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 transition-colors dark:bg-slate-950 dark:text-slate-100">
      <Header />

      <main className="mx-auto max-w-7xl space-y-10 px-4 py-8 sm:px-6 lg:px-8">
        <EnergyMixSection
          data={energyMix.data}
          loading={energyMix.loading}
          error={energyMix.error}
          onRetry={energyMix.refetch}
        />

        {energyMix.data && (
          <CleanEnergyTrendChart timeline={energyMix.data.timeline} />
        )}

        <OptimalWindowSection
          result={optimalWindow.result}
          loading={optimalWindow.loading}
          error={optimalWindow.error}
          onCalculate={optimalWindow.calculate}
          onBookWindow={handleBookOptimalWindow}
        />

        <section id="reservations-section" className="space-y-6">
          <div className="flex items-center gap-2.5">
            <PlugZap className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
            <h2 className="text-xl font-bold text-slate-900 dark:text-white">
              {t.navReservations}
            </h2>
          </div>

          {reservations.error !== null && !reservations.loading && (
            <div
              role="alert"
              className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-rose-200 bg-rose-50 p-4 text-rose-800 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-200"
            >
              <div className="flex items-center gap-3">
                <AlertTriangle className="h-5 w-5 shrink-0" />
                <p className="text-sm font-medium">
                  {translateError(reservations.error, t)}
                </p>
              </div>
              <button
                type="button"
                onClick={reservations.refetch}
                className="rounded-lg bg-rose-600 px-3.5 py-1.5 text-sm font-medium text-white transition hover:bg-rose-700"
              >
                {t.retry}
              </button>
            </div>
          )}

          {reservations.loading ? (
            <div className="grid gap-6 lg:grid-cols-2" aria-busy="true">
              <div className="h-80 animate-pulse rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900" />
              <div className="h-80 animate-pulse rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900" />
            </div>
          ) : (
            <div className="space-y-6">
              <div className="grid gap-6 lg:grid-cols-12">
                <div className="lg:col-span-5">
                  <BookingForm
                    key={prefill?.key ?? "default"}
                    chargers={reservations.chargers}
                    submitting={reservations.submitting}
                    initialStartTime={prefill?.startTime}
                    initialDuration={prefill?.durationHours}
                    prefillNotice={prefill !== null}
                    onSubmit={reservations.create}
                  />
                </div>
                <div className="lg:col-span-7">
                  <ReservationCalendar
                    chargers={reservations.chargers}
                    reservations={reservations.reservations}
                  />
                </div>
              </div>

              <ReservationList
                chargers={reservations.chargers}
                reservations={reservations.reservations}
                cancellingId={reservations.cancellingId}
                onCancel={reservations.cancel}
              />
            </div>
          )}
        </section>
      </main>
    </div>
  );
}

export default App;
