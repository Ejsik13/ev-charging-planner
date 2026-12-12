import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { ApiError } from "../api/httpClient";
import { BookingForm } from "../components/BookingForm";
import { LanguageProvider } from "../i18n/LanguageContext";
import type { Charger } from "../types/api";

const mockChargers: Charger[] = [
  {
    id: "chg-1",
    code: "UK-LON-01",
    name: "Canary Wharf Fast A1",
    location: "London",
    powerKw: 22,
    connector: "Type 2",
  },
  {
    id: "chg-2",
    code: "UK-MAN-01",
    name: "Piccadilly Hub C1",
    location: "Manchester",
    powerKw: 150,
    connector: "CCS2",
  },
];

describe("BookingForm", () => {
  it("prevents submitting a reservation in the past", async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();

    render(
      <LanguageProvider>
        <BookingForm
          chargers={mockChargers}
          submitting={false}
          initialStartTime="2020-01-01T10:00"
          onSubmit={onSubmit}
        />
      </LanguageProvider>,
    );

    await user.click(
      screen.getByRole("button", { name: "Zarezerwuj ładowarkę" }),
    );

    expect(onSubmit).not.toHaveBeenCalled();
    expect(screen.getByRole("alert")).toHaveTextContent(
      /nie może zaczynać się w przeszłości/i,
    );
  });

  it("submits valid booking details and displays confirmation", async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn().mockResolvedValue(undefined);
    const futureLocal = "2028-06-15T14:00";

    render(
      <LanguageProvider>
        <BookingForm
          chargers={mockChargers}
          submitting={false}
          initialStartTime={futureLocal}
          initialDuration={3}
          onSubmit={onSubmit}
        />
      </LanguageProvider>,
    );

    await user.selectOptions(screen.getByLabelText("Ładowarka"), "chg-2");
    await user.type(
      screen.getByLabelText("Notatka (opcjonalnie)"),
      "Office trip",
    );
    await user.click(
      screen.getByRole("button", { name: "Zarezerwuj ładowarkę" }),
    );

    expect(onSubmit).toHaveBeenCalledWith({
      chargerId: "chg-2",
      startTime: new Date(futureLocal).toISOString(),
      durationHours: 3,
      note: "Office trip",
    });

    expect(await screen.findByRole("status")).toHaveTextContent(
      "Rezerwacja została utworzona.",
    );
  });

  it("shows a conflict message when the charger slot is already taken", async () => {
    const user = userEvent.setup();
    const onSubmit = vi
      .fn()
      .mockRejectedValue(
        new ApiError(409, "RESERVATION_CONFLICT", "Slot busy"),
      );

    render(
      <LanguageProvider>
        <BookingForm
          chargers={mockChargers}
          submitting={false}
          initialStartTime="2028-06-15T14:00"
          onSubmit={onSubmit}
        />
      </LanguageProvider>,
    );

    await user.click(
      screen.getByRole("button", { name: "Zarezerwuj ładowarkę" }),
    );

    expect(await screen.findByRole("alert")).toHaveTextContent(
      /wybrana ładowarka jest już zajęta/i,
    );
  });

  it("disables all fields while request is submitting", () => {
    render(
      <LanguageProvider>
        <BookingForm
          chargers={mockChargers}
          submitting={true}
          initialStartTime="2028-06-15T14:00"
          onSubmit={vi.fn()}
        />
      </LanguageProvider>,
    );

    expect(screen.getByLabelText("Ładowarka")).toBeDisabled();
    expect(screen.getByLabelText("Data i godzina rozpoczęcia")).toBeDisabled();
    expect(screen.getByLabelText("Czas ładowania (godziny)")).toBeDisabled();
    expect(screen.getByLabelText("Notatka (opcjonalnie)")).toBeDisabled();
    expect(
      screen.getByRole("button", { name: /rezerwowanie/i }),
    ).toBeDisabled();
  });
});
