import type { FuelType } from "../types/api";

export type Language = "pl" | "en";

export const translations = {
  pl: {
    appTitle: "Planer Ładowania EV",
    appSubtitle: "Miks energetyczny Wielkiej Brytanii i rezerwacja ładowarek",
    themeLight: "Tryb jasny",
    themeDark: "Tryb ciemny",
    navEnergy: "Miks i okno ładowania",
    navReservations: "Rezerwacje ładowarek",
    refresh: "Odśwież",
    loadingData: "Ładowanie danych...",
    retry: "Spróbuj ponownie",

    energySectionTitle: "Prognoza miksu energetycznego (3 dni)",
    cleanestDayBadge: "Najczystszy dzień",
    cleanEnergyLabel: "Czysta energia",
    partialDataNotice:
      "Zewnętrzne API zwróciło niepełny zestaw interwałów dla części dni. Średnie wyliczono na podstawie dostępnych danych.",
    partialDayBadge: "Niepełne dane",
    noDayData: "Brak danych prognozy dla tego dnia",
    intervalsCount: "interwałów",
    today: "Dziś",
    tomorrow: "Jutro",
    dayAfterTomorrow: "Pojutrze",
    trendChartTitle: "Zmiana udziału czystej energii w czasie",
    trendChartSubtitle:
      "Interwały 30-minutowe na podstawie danych Carbon Intensity API",
    otherSources: "Inne źródła",

    optimalTitle: "Znajdź najlepsze okno ładowania",
    optimalSubtitle:
      "Wybierz czas ładowania (1–6 godzin), aby wyznaczyć najczystszy przedział w ciągu dwóch kolejnych dni.",
    durationLabel: "Czas ładowania (godziny)",
    hoursShort: "h",
    calculateBtn: "Oblicz okno",
    calculatingBtn: "Obliczanie...",
    optimalResultTitle: "Rekomendowane okno ładowania",
    startLabel: "Start",
    endLabel: "Koniec",
    avgCleanLabel: "Średni udział czystej energii",
    partialForecastHint: "Obliczono na podstawie częściowej prognozy z API.",
    bookThisWindowBtn: "Zarezerwuj to okno",
    validationHoursRange: "Podaj pełną liczbę godzin od 1 do 6.",

    bookingFormTitle: "Nowa rezerwacja ładowarki",
    chargerLabel: "Ładowarka",
    selectChargerPlaceholder: "Wybierz ładowarkę...",
    startDateTimeLabel: "Data i godzina rozpoczęcia",
    noteLabel: "Notatka (opcjonalnie)",
    notePlaceholder: "np. Dojazd do biura, numer rejestracyjny...",
    createBookingBtn: "Zarezerwuj ładowarkę",
    creatingBookingBtn: "Rezerwowanie...",
    bookingSuccess: "Rezerwacja została utworzona.",
    prefilledFromOptimal: "Wypełniono terminem z najlepszego okna ładowania.",
    validationPastDate: "Rezerwacja nie może zaczynać się w przeszłości.",
    validationRequiredFields: "Wybierz ładowarkę i poprawną datę rozpoczęcia.",

    reservationsListTitle: "Twoje rezerwacje",
    filterAllChargers: "Wszystkie ładowarki",
    showCancelled: "Pokaż anulowane",
    exportCsv: "Eksport CSV",
    exportIcs: "Eksport kalendarza (.ics)",
    noReservations: "Brak rezerwacji spełniających wybrane kryteria.",
    cancelBtn: "Anuluj",
    cancellingBtn: "Anulowanie...",
    statusActive: "Aktywna",
    statusCancelled: "Anulowana",

    calendarTitle: "Kalendarz zajętości ładowarek",
    calendarSubtitle: "Kliknij dzień z rezerwacjami, aby zobaczyć szczegóły",
    prevMonth: "Poprzedni miesiąc",
    nextMonth: "Następny miesiąc",
    todayBtn: "Dziś",
    weekdays: ["Pon", "Wt", "Śr", "Czw", "Pt", "Sob", "Ndz"],
    selectedDayEmpty: "Brak aktywnych rezerwacji w tym dniu.",
    moreItems: "więcej",

    fuels: {
      wind: "Wiatr",
      solar: "Słońce",
      nuclear: "Atom",
      hydro: "Woda",
      biomass: "Biomasa",
      gas: "Gaz",
      coal: "Węgiel",
      imports: "Import",
      other: "Inne",
    } satisfies Record<FuelType, string>,

    errors: {
      NETWORK_ERROR:
        "Nie udało się połączyć z serwerem. Sprawdź połączenie i spróbuj ponownie.",
      UPSTREAM_API_UNREACHABLE:
        "Zewnętrzne API miksu energetycznego jest chwilowo niedostępne.",
      UPSTREAM_API_ERROR:
        "Zewnętrzne API zwróciło błąd. Spróbuj ponownie za chwilę.",
      UPSTREAM_INVALID_PAYLOAD:
        "Zewnętrzne API zwróciło nieoczekiwany format danych.",
      INSUFFICIENT_FORECAST_DATA:
        "Brak wystarczającej liczby ciągłych interwałów prognozy dla wybranej długości ładowania.",
      RESERVATION_CONFLICT:
        "Wybrana ładowarka jest już zajęta w tym przedziale czasowym.",
      START_TIME_IN_PAST:
        "Termin rezerwacji nie może zaczynać się w przeszłości.",
      INVALID_DURATION: "Czas ładowania musi wynosić od 1 do 6 pełnych godzin.",
      CHARGER_NOT_FOUND: "Wybrana ładowarka nie istnieje.",
      RESERVATION_NOT_FOUND: "Nie znaleziono tej rezerwacji.",
      RESERVATION_ALREADY_CANCELLED: "Ta rezerwacja została już anulowana.",
      VALIDATION_ERROR: "Sprawdź poprawność wpisanych danych.",
      DEFAULT: "Wystąpił nieoczekiwany błąd. Spróbuj ponownie.",
    } as Record<string, string>,
  },
  en: {
    appTitle: "EV Charging Planner",
    appSubtitle: "UK energy mix insights and smart charger reservations",
    themeLight: "Light mode",
    themeDark: "Dark mode",
    navEnergy: "Energy Mix & Window",
    navReservations: "Charger Reservations",
    refresh: "Refresh",
    loadingData: "Loading data...",
    retry: "Try again",

    energySectionTitle: "3-Day Energy Mix Forecast",
    cleanestDayBadge: "Cleanest day",
    cleanEnergyLabel: "Clean energy",
    partialDataNotice:
      "The external API returned a partial set of intervals for some days. Averages are computed from available slots.",
    partialDayBadge: "Partial data",
    noDayData: "No forecast data available for this day",
    intervalsCount: "intervals",
    today: "Today",
    tomorrow: "Tomorrow",
    dayAfterTomorrow: "Day after tomorrow",
    trendChartTitle: "Clean Energy Share Over Time",
    trendChartSubtitle: "30-minute intervals from the UK Carbon Intensity API",
    otherSources: "Other sources",

    optimalTitle: "Find the Best Charging Window",
    optimalSubtitle:
      "Choose your charging duration (1–6 hours) to find the cleanest slot across the next two days.",
    durationLabel: "Charging duration (hours)",
    hoursShort: "h",
    calculateBtn: "Calculate window",
    calculatingBtn: "Calculating...",
    optimalResultTitle: "Recommended Charging Window",
    startLabel: "Start",
    endLabel: "End",
    avgCleanLabel: "Average clean energy share",
    partialForecastHint: "Calculated from a partial API forecast.",
    bookThisWindowBtn: "Book this window",
    validationHoursRange: "Enter a whole number between 1 and 6 hours.",

    bookingFormTitle: "New Charger Reservation",
    chargerLabel: "Charger",
    selectChargerPlaceholder: "Select a charger...",
    startDateTimeLabel: "Start date & time",
    noteLabel: "Note (optional)",
    notePlaceholder: "e.g. Office commute, license plate...",
    createBookingBtn: "Book charger",
    creatingBookingBtn: "Booking...",
    bookingSuccess: "Reservation created successfully.",
    prefilledFromOptimal: "Pre-filled with the recommended charging window.",
    validationPastDate: "Reservation cannot start in the past.",
    validationRequiredFields: "Please select a charger and a valid start time.",

    reservationsListTitle: "Reservations",
    filterAllChargers: "All chargers",
    showCancelled: "Show cancelled",
    exportCsv: "Export CSV",
    exportIcs: "Export Calendar (.ics)",
    noReservations: "No reservations match the current filters.",
    cancelBtn: "Cancel",
    cancellingBtn: "Cancelling...",
    statusActive: "Active",
    statusCancelled: "Cancelled",

    calendarTitle: "Charger Availability Calendar",
    calendarSubtitle: "Click a day with bookings to inspect its schedule",
    prevMonth: "Previous month",
    nextMonth: "Next month",
    todayBtn: "Today",
    weekdays: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"],
    selectedDayEmpty: "No active reservations on this day.",
    moreItems: "more",

    fuels: {
      wind: "Wind",
      solar: "Solar",
      nuclear: "Nuclear",
      hydro: "Hydro",
      biomass: "Biomass",
      gas: "Gas",
      coal: "Coal",
      imports: "Imports",
      other: "Other",
    } satisfies Record<FuelType, string>,

    errors: {
      NETWORK_ERROR:
        "Unable to connect to the server. Please check your connection.",
      UPSTREAM_API_UNREACHABLE:
        "The external energy mix API is temporarily unavailable.",
      UPSTREAM_API_ERROR:
        "The external API returned an error. Please try again later.",
      UPSTREAM_INVALID_PAYLOAD:
        "The external API returned an unexpected payload.",
      INSUFFICIENT_FORECAST_DATA:
        "Not enough contiguous forecast slots available for the requested duration.",
      RESERVATION_CONFLICT:
        "The selected charger is already reserved during this time window.",
      START_TIME_IN_PAST: "Reservation cannot start in the past.",
      INVALID_DURATION:
        "Charging duration must be a whole number between 1 and 6 hours.",
      CHARGER_NOT_FOUND: "The selected charger does not exist.",
      RESERVATION_NOT_FOUND: "Reservation could not be found.",
      RESERVATION_ALREADY_CANCELLED:
        "This reservation has already been cancelled.",
      VALIDATION_ERROR: "Please verify the submitted fields.",
      DEFAULT: "An unexpected error occurred. Please try again.",
    } as Record<string, string>,
  },
} as const;

export type TranslationSet = (typeof translations)[Language];
