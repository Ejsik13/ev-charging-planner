import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ReactNode } from "react";
import { describe, expect, it, vi } from "vitest";
import { ApiError } from "../api/httpClient";
import { EnergyMixSection } from "../components/EnergyMixSection";
import { LanguageProvider } from "../i18n/LanguageContext";
import type { EnergyMixResponse } from "../types/api";

vi.mock("recharts", () => ({
  ResponsiveContainer: ({ children }: { children?: ReactNode }) => (
    <div data-testid="chart-container">{children}</div>
  ),
  PieChart: ({ children }: { children?: ReactNode }) => <div>{children}</div>,
  Pie: () => <div data-testid="pie-chart" />,
  Cell: () => null,
  Tooltip: () => null,
}));

const sampleMix: EnergyMixResponse = {
  isPartial: true,
  timeline: [],
  days: [
    {
      date: "2027-06-15",
      averages: { wind: 25, solar: 15, gas: 60 },
      cleanPercentage: 40,
      intervalCount: 48,
      expectedIntervals: 48,
      isPartial: false,
      hasData: true,
    },
    {
      date: "2027-06-16",
      averages: { wind: 75, solar: 10, gas: 15 },
      cleanPercentage: 85,
      intervalCount: 24,
      expectedIntervals: 48,
      isPartial: true,
      hasData: true,
    },
    {
      date: "2027-06-17",
      averages: {},
      cleanPercentage: 0,
      intervalCount: 0,
      expectedIntervals: 48,
      isPartial: true,
      hasData: false,
    },
  ],
};

describe("EnergyMixSection", () => {
  it("renders loading skeleton while fetching data", () => {
    render(
      <LanguageProvider>
        <EnergyMixSection
          data={null}
          loading={true}
          error={null}
          onRetry={vi.fn()}
        />
      </LanguageProvider>,
    );

    expect(screen.getByLabelText("Ładowanie danych...")).toHaveAttribute(
      "aria-busy",
      "true",
    );
  });

  it("renders error alert and triggers retry on click", async () => {
    const user = userEvent.setup();
    const onRetry = vi.fn();

    render(
      <LanguageProvider>
        <EnergyMixSection
          data={null}
          loading={false}
          error={
            new ApiError(502, "UPSTREAM_API_UNREACHABLE", "Upstream failed")
          }
          onRetry={onRetry}
        />
      </LanguageProvider>,
    );

    expect(screen.getByRole("alert")).toHaveTextContent(
      /zewnętrzne api miksu energetycznego jest chwilowo niedostępne/i,
    );

    await user.click(screen.getByRole("button", { name: "Spróbuj ponownie" }));
    expect(onRetry).toHaveBeenCalledTimes(1);
  });

  it("highlights the cleanest day and handles partial or missing forecast days", () => {
    render(
      <LanguageProvider>
        <EnergyMixSection
          data={sampleMix}
          loading={false}
          error={null}
          onRetry={vi.fn()}
        />
      </LanguageProvider>,
    );

    expect(screen.getByText("Najczystszy dzień")).toBeInTheDocument();
    expect(screen.getByText("85.0%")).toBeInTheDocument();
    expect(screen.getByText("40.0%")).toBeInTheDocument();
    expect(
      screen.getByText("Brak danych prognozy dla tego dnia"),
    ).toBeInTheDocument();
    expect(screen.getByText(/niepełny zestaw interwałów/i)).toBeInTheDocument();
    expect(screen.getAllByTestId("pie-chart")).toHaveLength(2);
  });
});
