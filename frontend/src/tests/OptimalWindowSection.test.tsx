import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { ApiError } from "../api/httpClient";
import { OptimalWindowSection } from "../components/OptimalWindowSection";
import { LanguageProvider } from "../i18n/LanguageContext";
import type { OptimalWindowResponse } from "../types/api";

const sampleResult: OptimalWindowResponse = {
  start: "2027-06-16T02:00:00Z",
  end: "2027-06-16T05:00:00Z",
  durationHours: 3,
  cleanPercentage: 78.5,
  isPartialForecast: false,
};

describe("OptimalWindowSection", () => {
  it("submits selected charging duration via quick buttons", async () => {
    const user = userEvent.setup();
    const onCalculate = vi.fn().mockResolvedValue(undefined);

    render(
      <LanguageProvider>
        <OptimalWindowSection
          result={null}
          loading={false}
          error={null}
          onCalculate={onCalculate}
          onBookWindow={vi.fn()}
        />
      </LanguageProvider>,
    );

    await user.click(screen.getByRole("button", { name: "3h" }));
    await user.click(screen.getByRole("button", { name: "Oblicz okno" }));

    expect(onCalculate).toHaveBeenCalledWith(3);
  });

  it("disables controls while calculation is in progress", () => {
    render(
      <LanguageProvider>
        <OptimalWindowSection
          result={null}
          loading={true}
          error={null}
          onCalculate={vi.fn()}
          onBookWindow={vi.fn()}
        />
      </LanguageProvider>,
    );

    expect(
      screen.getByRole("spinbutton", { name: "Czas ładowania (godziny)" }),
    ).toBeDisabled();
    expect(screen.getByRole("button", { name: /obliczanie/i })).toBeDisabled();
  });

  it("renders recommended window and passes it to onBookWindow", async () => {
    const user = userEvent.setup();
    const onBookWindow = vi.fn();

    render(
      <LanguageProvider>
        <OptimalWindowSection
          result={sampleResult}
          loading={false}
          error={null}
          onCalculate={vi.fn()}
          onBookWindow={onBookWindow}
        />
      </LanguageProvider>,
    );

    expect(screen.getByText("78.5%")).toBeInTheDocument();

    await user.click(
      screen.getByRole("button", { name: /zarezerwuj to okno/i }),
    );
    expect(onBookWindow).toHaveBeenCalledWith(sampleResult);
  });

  it("displays translated API error when forecast data is insufficient", () => {
    render(
      <LanguageProvider>
        <OptimalWindowSection
          result={null}
          loading={false}
          error={
            new ApiError(503, "INSUFFICIENT_FORECAST_DATA", "Insufficient data")
          }
          onCalculate={vi.fn()}
          onBookWindow={vi.fn()}
        />
      </LanguageProvider>,
    );

    expect(screen.getByRole("alert")).toHaveTextContent(
      /brak wystarczającej liczby ciągłych interwałów/i,
    );
  });
});
