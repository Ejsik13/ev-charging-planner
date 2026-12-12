# UK EV Charging Planner

> 🇬🇧 [English version (README.md)](./README.md)

Aplikacja webowa dla kierowców samochodów elektrycznych w Wielkiej Brytanii. Pozwala sprawdzić prognozowany miks energetyczny na najbliższe 3 dni (Carbon Intensity API), wyznaczyć najczystsze okno ładowania (1–6 h) oraz zarządzać rezerwacjami ładowarek w relacyjnej bazie danych.

## Wdrożenie (Live Demo)

- **Frontend:** `https://ev-charging-planner-edfm.onrender.com`
- **Backend API (health check):** `https://ev-charging-backend-9xnr.onrender.com/api/health`

_(Uwaga: backend działa w darmowym planie Render, więc pierwsze zapytanie po dłuższej bezczynności może potrwać kilkadziesiąt sekund — cold start)._

---

## Struktura repozytorium

Projekt ma strukturę monorepo z wyraźnie rozdzielonymi, niezależnymi aplikacjami:

```text
ev-charging-planner/
├── backend/       # Node.js 22 + Express 5 + TypeScript + Prisma + PostgreSQL (Neon)
├── frontend/      # React 19 + TypeScript + Vite + Tailwind CSS v4 + Recharts
└── README.md
```

---

## Kluczowe decyzje projektowe

1. **Monorepo z dwoma niezależnymi aplikacjami**
   Ułatwia uruchomienie, przegląd kodu i utrzymanie spójnej dokumentacji w jednym miejscu, przy jednoczesnym pełnym rozdzieleniu zależności, konfiguracji TypeScript, testów i procesu wdrożenia (`Root Directory` na Render).

2. **Architektura warstwowa backendu (`routes → controllers → services → repositories / clients`)**
   Kontrolery odpowiadają wyłącznie za parsowanie/walidację żądań (Zod) i zwracanie odpowiedzi HTTP. Cała logika domenowa (obliczenia miksu, algorytm okna przesuwnego, reguły rezerwacji) znajduje się w serwisach, a dostęp do bazy i zewnętrznego API jest wydzielony do repozytoriów/klientów za interfejsami — co upraszcza utrzymanie i testowanie (Dependency Injection).

3. **Ochrona przed nakładaniem rezerwacji na poziomie transakcji DB**
   Sprawdzenie kolizji czasowych i zapis nowej rezerwacji wykonywane są w jednej transakcji PostgreSQL z blokadą wiersza wybranej ładowarki (`SELECT ... FOR UPDATE`). Zapobiega to problemom _race condition_, gdy dwóch użytkowników próbuje jednocześnie zarezerwować tę samą ładowarkę, nie blokując przy tym rezerwacji innych ładowarek.

4. **Soft cancel zamiast twardego usuwania**
   Anulowanie rezerwacji zmienia jej status na `CANCELLED`, natychmiast zwalniając termin do ponownej rezerwacji przy zachowaniu historii.

5. **Odporność na niepełne dane z Carbon Intensity API**
   - Zamiast odrzucać całe żądanie przy braku części slotów 30-minutowych, endpoint miksu zwraca flagi `isPartial`, `hasData` oraz liczbę dostępnych interwałów dla każdego dnia.
   - Algorytm wyznaczania optymalnego okna dzieli posortowane interwały na ciągłe segmenty czasowe, dzięki czemu brakujący slot w API nie powoduje rozciągnięcia okna poza zadeklarowaną liczbę godzin.

6. **Walidacja runtime i spójna obsługa błędów**
   Wszystkie dane wejściowe, zmienne środowiskowe oraz odpowiedź z zewnętrznego API są walidowane przez **Zod**, a błędy domenowe trafiają do centralnego `errorHandlera` zwracającego ustandaryzowane kody błędów (`400`, `404`, `409`, `502`, `503`), które frontend mapuje na komunikaty PL/EN.

7. **Cienki `App.tsx` i separacja logiki na frontendzie**
   Komunikacja HTTP i zarządzanie stanem (z obsługą `AbortController`) są wydzielone do warstwy `src/api/` i custom hooków (`useEnergyMix`, `useOptimalWindow`, `useReservations`).

---

## Strategia testowania

Testy uruchomiono w **Vitest** w obu aplikacjach i skoncentrowano na obszarach o największym ryzyku błędów biznesowych:

- **Backend — testy jednostkowe (`tests/energyCalculations.test.ts`, `tests/reservationService.test.ts`):**
  - sumowanie wyłącznie źródeł czystej energii,
  - agregacja niepełnych lub brakujących dni z zewnętrznego API,
  - optymalne okno przechodzące przez północ oraz brak „przeskakiwania” przez dziury w danych,
  - odrzucanie rezerwacji w przeszłości, spoza zakresu 1–6 pełnych godzin oraz błędnego anulowania.
- **Backend — testy integracyjne API (`tests/api.test.ts` z Supertest):**
  - pełny przepływ HTTP przez prawdziwą konfigurację `createApp()` (walidacja Zod, `errorHandler`, kody statusu),
  - konflikt nakładających się rezerwacji na tej samej ładowarce (`409`),
  - równoległa rezerwacja różnych ładowarek w tym samym czasie (`201`),
  - rezerwacja stykowa (_back-to-back_) oraz zwolnienie terminu po anulowaniu,
  - obsługa niedostępności zewnętrznego API (`502`) i niewystarczającej liczby danych prognozy (`503`).
- **Frontend — testy komponentów, integracji i narzędzi (`src/tests/`):**
  - stany ładowania (skeletony, blokowanie pól `disabled` w formularzach), obsługa błędów i ponawianie zapytań,
  - wyróżnianie najczystszego dnia i obsługa dni bez danych,
  - walidacja dat z przeszłości i wyświetlanie błędu konfliktu `409` przy rezerwacji,
  - przepływ end-to-end w `App.test.tsx` (ładowanie danych, wyliczenie okna, anulowanie rezerwacji, zmiana języka),
  - poprawność generowania plików CSV (escapowanie znaków) oraz ICS (tylko aktywne rezerwacje).

---

## Dodatki wykraczające poza wymagania

- **Tryb jasny i ciemny (Light / Dark mode)** z zapamiętywaniem wyboru w `localStorage` i detekcją preferencji systemu.
- **Wielojęzyczność (PL / EN)** obejmująca interfejs, nazwy źródeł energii, daty oraz komunikaty błędów.
- **Wykres trendu udziału czystej energii w czasie** (interwały 30-minutowe na wykresie warstwowym).
- **Szybkie przeniesienie rekomendowanego okna do formularza („Zarezerwuj to okno”)** — automatyczne wypełnienie daty i długości ładowania.
- **Eksport rezerwacji do CSV oraz kalendarza iCalendar (`.ics`)** (gotowy do importu w Google Calendar / Outlook / Apple Calendar).
- **Wyróżnienie najczystszego dnia** oraz obsługa niepełnych prognoz z czytelnymi oznaczeniami w UI.
- **Opcjonalne notatki przy rezerwacji** oraz filtrowanie listy i kalendarza według wybranej ładowarki.
- **Multi-stage Docker build** z użytkownikiem bez uprawnień `root` i strukturalnym logowaniem (**Pino**).

---

## Endpointy API

| Metoda  | Ścieżka                                 | Opis                                                                       |
| :------ | :-------------------------------------- | :------------------------------------------------------------------------- |
| `GET`   | `/api/health`                           | Status działania serwisu                                                   |
| `GET`   | `/api/energy/mix`                       | 3-dniowy miks energetyczny + oś czasu 30-min                               |
| `GET`   | `/api/energy/optimal-window?hours=1..6` | Najczystsze okno ładowania na 2 kolejne dni                                |
| `GET`   | `/api/chargers`                         | Lista dostępnych ładowarek                                                 |
| `GET`   | `/api/reservations?chargerId=&status=`  | Lista rezerwacji (`ACTIVE` / `CANCELLED` / `ALL`)                          |
| `POST`  | `/api/reservations`                     | Utworzenie rezerwacji (`chargerId`, `startTime`, `durationHours`, `note?`) |
| `PATCH` | `/api/reservations/:id/cancel`          | Anulowanie rezerwacji                                                      |

---

## Uruchomienie lokalne

### Wymagania

- Node.js 20.19+ (zalecane 22 LTS)
- Relacyjna baza PostgreSQL (np. darmowy projekt w [Neon](https://neon.tech))

### 1. Backend

```bash
cd backend
cp .env.example .env
# Uzupełnij DATABASE_URL w pliku backend/.env
npm install
npx prisma migrate deploy
npm run db:seed
npm run dev
```

Serwer uruchomi się pod adresem `http://localhost:4000`.

### 2. Frontend

W drugim terminalu:

```bash
cd frontend
cp .env.example .env
npm install
npm run dev
```

Aplikacja uruchomi się pod adresem `http://localhost:5173`.

### 3. Testy i linting

```bash
# Backend
cd backend
npm test
npm run lint
npm run build

# Frontend
cd frontend
npm test
npm run lint
npm run build
```
