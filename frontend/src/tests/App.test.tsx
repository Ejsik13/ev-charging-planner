import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ReactNode } from "react";
import { describe, expect, it, vi } from "vitest";
import App from "../App";
import { ThemeProvider } from "../context/ThemeContext";
import { LanguageProvider } from "../i18n/LanguageContext";
import type { Charger, EnergyMixResponse, Reservation } from "../types/api";

vi.mock("recharts", () => ({
  ResponsiveContainer: ({ children }: { children?: ReactNode }) => (
    <div data-testid="chart-container">{children}</div>
  ),
  PieChart: ({ children }: { children?: ReactNode }) => <div>{children}</div>,
  Pie: () => <div data-testid="pie-chart" />,
  Cell: () => null,
  Tooltip: () => null,
  AreaChart: () => <div data-testid="area-chart" />,
  Area: () => <div data-testid="area-chart" />,
  CartesianGrid: () => null,
  XAxis: () => null,
  YAxis: () => null,
}));

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

const mockChargers: Charger[] = [
  {
    id: "chg-1",
    code: "UK-LON-01",
    name: "Canary Wharf Fast A1",
    location: "London",
    powerKw: 22,
    connector: "Type 2",
  },
];

const mockMix: EnergyMixResponse = {
  isPartial: false,
  timeline: [
    { from: "2027-06-15T00:00Z", to: "2027-06-15T00:30Z", cleanPercentage: 65 },
  ],
  days: [
    {
      date: "2027-06-15",
      averages: { wind: 60, gas: 40 },
      cleanPercentage: 60,
      intervalCount: 48,
      expectedIntervals: 48,
      isPartial: false,
      hasData: true,
    },
    {
      date: "2027-06-16",
      averages: { wind: 50, solar: 20, gas: 30 },
      cleanPercentage: 70,
      intervalCount: 48,
      expectedIntervals: 48,
      isPartial: false,
      hasData: true,
    },
    {
      date: "2027-06-17",
      averages: { wind: 50, gas: 50 },
      cleanPercentage: 50,
      intervalCount: 48,
      expectedIntervals: 48,
      isPartial: false,
      hasData: true,
    },
  ],
};

const existingReservation: Reservation = {
  id: "res-1",
  chargerId: "chg-1",
  charger: mockChargers[0]!,
  startTime: "2028-06-16T08:00:00.000Z",
  endTime: "2028-06-16T10:00:00.000Z",
  status: "ACTIVE",
  note: "Morning session",
  createdAt: "2027-06-15T07:00:00.000Z",
};

function renderApp() {
  return render(
    <ThemeProvider>
      <LanguageProvider>
        <App />
      </LanguageProvider>
    </ThemeProvider>,
  );
}

describe("App integration", () => {
  it("loads data, calculates optimal window, cancels a reservation, and switches language", async () => {
    const user = userEvent.setup();

    vi.spyOn(globalThis, "fetch").mockImplementation(async (input, init) => {
      const url =
        typeof input === "string"
          ? input
          : input instanceof URL
            ? input.toString()
            : input.url;

      if (url.includes("/api/energy/mix")) {
        return jsonResponse(mockMix);
      }

      if (url.includes("/api/energy/optimal-window")) {
        return jsonResponse({
          start: "2028-06-16T02:00:00Z",
          end: "2028-06-16T04:00:00Z",
          durationHours: 2,
          cleanPercentage: 82.4,
          isPartialForecast: false,
        });
      }

      if (url.includes("/api/chargers")) {
        return jsonResponse({ chargers: mockChargers });
      }

      if (
        url.includes("/api/reservations/res-1/cancel") &&
        init?.method === "PATCH"
      ) {
        return jsonResponse({
          reservation: { ...existingReservation, status: "CANCELLED" },
        });
      }

      if (url.includes("/api/reservations")) {
        return jsonResponse({ reservations: [existingReservation] });
      }

      return jsonResponse(
        { error: { code: "NOT_FOUND", message: "Not found" } },
        404,
      );
    });

    renderApp();

    // 1. Mix & existing reservation load
    expect(await screen.findByText("70.0%")).toBeInTheDocument();
    expect(await screen.findByText(/Morning session/)).toBeInTheDocument();

    // 2. Calculate optimal charging window
    await user.click(screen.getByRole("button", { name: "Oblicz okno" }));
    expect(await screen.findByText("82.4%")).toBeInTheDocument();

    // 3. Cancel active reservation
    await user.click(screen.getByRole("button", { name: "Anuluj" }));
    await waitFor(() => {
      expect(screen.queryByText(/Morning session/)).not.toBeInTheDocument();
    });

    // 4. Switch language from PL to EN
    await user.click(screen.getByRole("button", { name: "Toggle language" }));
    expect(
      screen.getByRole("heading", { name: "EV Charging Planner" }),
    ).toBeInTheDocument();
  });
});
