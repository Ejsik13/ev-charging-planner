# UK EV Charging Planner

> 🇵🇱 [Wersja polska (README.pl.md)](./README.pl.md)

A web application for electric vehicle drivers in the United Kingdom. It lets users check the forecasted 3-day UK energy mix (via the Carbon Intensity API), find the cleanest charging window (1–6 hours), and manage charger reservations stored in a relational database.

## Live Demo

- **Frontend:** `https://ev-charging-planner-edfm.onrender.com`
- **Backend API (health check):** `https://ev-charging-backend-9xnr.onrender.com/api/health`

_(Note: the backend runs on Render's free tier, so the first request after a period of inactivity may take up to ~50 seconds due to a cold start.)_

---

## Repository Structure

The project is organized as a monorepo with two clearly separated, independent applications:

```text
ev-charging-planner/
├── backend/       # Node.js 22 + Express 5 + TypeScript + Prisma + PostgreSQL (Neon)
├── frontend/      # React 19 + TypeScript + Vite + Tailwind CSS v4 + Recharts
├── README.md
└── README.pl.md
```

---

## Key Design Decisions

1. **Monorepo with two independent applications**
   Keeps setup, code review, and documentation in one place while keeping dependencies, TypeScript configs, tests, and deployment (`Root Directory` on Render) completely isolated.

2. **Layered backend architecture (`routes → controllers → services → repositories / clients`)**
   Controllers only handle HTTP request parsing/validation (Zod) and responses. All business logic (energy mix aggregation, sliding-window calculation, reservation rules) lives in services, while database and external API access are abstracted behind repository/client interfaces for maintainability and testability (Dependency Injection).

3. **Transaction-level protection against overlapping bookings**
   Overlap checks and booking creation run inside a single PostgreSQL transaction with a row-level lock on the selected charger (`SELECT ... FOR UPDATE`). This prevents race conditions when two users book the same charger simultaneously without blocking reservations on other chargers.

4. **Soft cancel instead of hard delete**
   Cancelling a reservation sets its status to `CANCELLED`, immediately freeing the slot for re-booking while preserving booking history.

5. **Resilience to partial Carbon Intensity API data**
   - Rather than failing the entire request when some 30-minute intervals are missing, the energy mix endpoint returns `isPartial`, `hasData`, and the number of available intervals per day.
   - The optimal window algorithm splits sorted intervals into contiguous segments so a gap in API data never stretches a window beyond the requested duration.

6. **Runtime validation and consistent error handling**
   All incoming parameters, environment variables, and external API responses are validated at runtime with **Zod**. Domain errors flow into a central `errorHandler` returning standardized error codes (`400`, `404`, `409`, `502`, `503`), which the frontend maps to localized PL/EN messages.

7. **Thin `App.tsx` and separation of concerns on the frontend**
   HTTP communication and state management (including `AbortController` cleanup) are extracted into `src/api/` and custom hooks (`useEnergyMix`, `useOptimalWindow`, `useReservations`).

---

## Testing Strategy

Both applications use **Vitest** and focus on the highest-risk domain logic and user flows:

- **Backend — unit tests (`tests/energyCalculations.test.ts`, `tests/reservationService.test.ts`):**
  - summing only clean energy sources,
  - aggregating partial or missing forecast days from the external API,
  - finding optimal windows across midnight and refusing to bridge across missing slots,
  - rejecting past start times, durations outside 1–6 whole hours, and invalid cancellations.
- **Backend — API integration tests (`tests/api.test.ts` with Supertest):**
  - end-to-end HTTP flow through the real `createApp()` setup (Zod validation, `errorHandler`, status codes),
  - overlapping booking conflict on the same charger (`409`),
  - concurrent reservations on different chargers (`201`),
  - back-to-back bookings and slot release after cancellation,
  - upstream API unavailability (`502`) and insufficient contiguous forecast data (`503`).
- **Frontend — component, integration, and utility tests (`src/tests/`):**
  - loading states (skeletons, disabled form controls), error handling, and retry flows,
  - highlighting the cleanest day and rendering partial/missing days,
  - client-side past-date validation and `409` conflict feedback during booking,
  - end-to-end flow in `App.test.tsx` (loading data, computing optimal window, cancelling a booking, switching language),
  - CSV escaping and ICS calendar export (active bookings only).

---

## Extras Beyond Core Requirements

- **Light & Dark mode** persisted in `localStorage` with system preference detection.
- **Bilingual UI (PL / EN)** covering labels, fuel names, date formatting, and error messages.
- **Clean energy trend chart** plotting 30-minute intervals as an area chart over time.
- **One-click "Book this window"** action that pre-fills the booking form with the recommended start time and duration.
- **CSV and iCalendar (`.ics`) export** compatible with Google Calendar, Outlook, and Apple Calendar.
- **Cleanest day highlight** and clear UI badges for partial/missing API forecasts.
- **Optional booking notes** and charger filtering across both the reservation list and calendar view.
- **Multi-stage Docker build** running as a non-root user with structured logging (**Pino**).

---

## API Endpoints

| Method  | Path                                    | Description                                                               |
| :------ | :-------------------------------------- | :------------------------------------------------------------------------ |
| `GET`   | `/api/health`                           | Service health check                                                      |
| `GET`   | `/api/energy/mix`                       | 3-day energy mix + 30-minute clean energy timeline                        |
| `GET`   | `/api/energy/optimal-window?hours=1..6` | Cleanest charging window across the next 2 days                           |
| `GET`   | `/api/chargers`                         | List of available chargers                                                |
| `GET`   | `/api/reservations?chargerId=&status=`  | List reservations (`ACTIVE` / `CANCELLED` / `ALL`)                        |
| `POST`  | `/api/reservations`                     | Create a reservation (`chargerId`, `startTime`, `durationHours`, `note?`) |
| `PATCH` | `/api/reservations/:id/cancel`          | Cancel an active reservation                                              |

---

## Running Locally

### Prerequisites

- Node.js 20.19+ (22 LTS recommended)
- PostgreSQL database (e.g. free tier on [Neon](https://neon.tech))

### 1. Backend

```bash
cd backend
cp .env.example .env
# Set DATABASE_URL in backend/.env
npm install
npx prisma migrate deploy
npm run db:seed
npm run dev
```

The API server runs at `http://localhost:4000`.

### 2. Frontend

In a second terminal:

```bash
cd frontend
cp .env.example .env
npm install
npm run dev
```

The web app runs at `http://localhost:5173`.

### 3. Tests & Linting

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
