import { describe, expect, it } from "vitest";
import type { Reservation } from "../types/api";
import { buildReservationsCsv, buildReservationsIcs } from "../utils/exporters";

const sampleReservations: Reservation[] = [
  {
    id: "res-1",
    chargerId: "chg-1",
    charger: {
      id: "chg-1",
      code: "UK-LON-01",
      name: "Canary Wharf Fast A1",
      location: "London, Canada Square",
      powerKw: 22,
      connector: "Type 2",
    },
    startTime: "2027-06-15T10:00:00.000Z",
    endTime: "2027-06-15T12:00:00.000Z",
    status: "ACTIVE",
    note: 'Client "VIP", bay 1',
    createdAt: "2027-06-14T08:00:00.000Z",
  },
  {
    id: "res-2",
    chargerId: "chg-1",
    charger: {
      id: "chg-1",
      code: "UK-LON-01",
      name: "Canary Wharf Fast A1",
      location: "London, Canada Square",
      powerKw: 22,
      connector: "Type 2",
    },
    startTime: "2027-06-16T10:00:00.000Z",
    endTime: "2027-06-16T11:00:00.000Z",
    status: "CANCELLED",
    note: null,
    createdAt: "2027-06-14T08:00:00.000Z",
  },
];

describe("exporters", () => {
  it("escapes commas and quotes in CSV output", () => {
    const csv = buildReservationsCsv(sampleReservations);

    expect(csv).toContain("Charger Code,Charger Name,Location");
    expect(csv).toContain('"London, Canada Square"');
    expect(csv).toContain('"Client ""VIP"", bay 1"');
    expect(csv).toContain("res-1");
    expect(csv).toContain("res-2");
  });

  it("exports only ACTIVE reservations into ICS calendar format", () => {
    const ics = buildReservationsIcs(sampleReservations);

    expect(ics).toContain("BEGIN:VCALENDAR");
    expect(ics).toContain("UID:res-1@ev-charging-planner");
    expect(ics).toContain("DTSTART:20270615T100000Z");
    expect(ics).toContain("DTEND:20270615T120000Z");
    expect(ics).not.toContain("UID:res-2@ev-charging-planner");
    expect(ics).toContain("END:VCALENDAR");
  });
});
