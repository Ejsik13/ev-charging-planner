import { Charger, ReservationStatus } from "@prisma/client";
import request from "supertest";
import { beforeEach, describe, expect, it } from "vitest";
import { createApp } from "../src/app";
import { ICarbonIntensityClient } from "../src/clients/carbonIntensityClient";
import { AppError } from "../src/errors/appError";
import { IChargerRepository } from "../src/repositories/chargerRepository";
import {
  CreateReservationRecord,
  IReservationRepository,
  ReservationFilter,
  ReservationWithCharger,
} from "../src/repositories/reservationRepository";
import { GenerationInterval } from "../src/types/energy";
import { buildUtcIsoAtDayOffset } from "../src/utils/energyCalculations";

const TEST_CHARGERS: Charger[] = [
  {
    id: "chg-1",
    code: "UK-LON-01",
    name: "Canary Wharf Fast A1",
    location: "London",
    powerKw: 22,
    connector: "Type 2",
    createdAt: new Date("2026-01-01T00:00:00Z"),
  },
  {
    id: "chg-2",
    code: "UK-MAN-01",
    name: "Piccadilly Hub C1",
    location: "Manchester",
    powerKw: 150,
    connector: "CCS2",
    createdAt: new Date("2026-01-01T00:00:00Z"),
  },
];

class InMemoryChargerRepository implements IChargerRepository {
  async findAll(): Promise<Charger[]> {
    return TEST_CHARGERS;
  }

  async findById(id: string): Promise<Charger | null> {
    return TEST_CHARGERS.find((c) => c.id === id) ?? null;
  }
}

class InMemoryReservationRepository implements IReservationRepository {
  private items: ReservationWithCharger[] = [];
  private seq = 1;

  async findAll(
    filter: ReservationFilter = {},
  ): Promise<ReservationWithCharger[]> {
    return this.items
      .filter((item) => {
        if (filter.chargerId && item.chargerId !== filter.chargerId)
          return false;
        if (filter.status && item.status !== filter.status) return false;
        return true;
      })
      .sort((a, b) => a.startTime.getTime() - b.startTime.getTime());
  }

  async findById(id: string): Promise<ReservationWithCharger | null> {
    return this.items.find((item) => item.id === id) ?? null;
  }

  async createWithOverlapCheck(
    input: CreateReservationRecord,
  ): Promise<ReservationWithCharger> {
    const charger = TEST_CHARGERS.find((c) => c.id === input.chargerId);
    if (!charger) {
      throw new AppError(
        404,
        "CHARGER_NOT_FOUND",
        "Selected charger does not exist",
      );
    }

    const conflict = this.items.find(
      (item) =>
        item.chargerId === input.chargerId &&
        item.status === ReservationStatus.ACTIVE &&
        item.startTime < input.endTime &&
        item.endTime > input.startTime,
    );

    if (conflict) {
      throw new AppError(
        409,
        "RESERVATION_CONFLICT",
        "Selected charger is already reserved during this time window",
      );
    }

    const record: ReservationWithCharger = {
      id: `res-${this.seq++}`,
      chargerId: input.chargerId,
      charger,
      startTime: input.startTime,
      endTime: input.endTime,
      status: ReservationStatus.ACTIVE,
      note: input.note ?? null,
      createdAt: new Date(),
    };

    this.items.push(record);
    return record;
  }

  async cancel(id: string): Promise<ReservationWithCharger> {
    const existing = this.items.find((item) => item.id === id);
    if (!existing) {
      throw new AppError(404, "RESERVATION_NOT_FOUND", "Reservation not found");
    }
    existing.status = ReservationStatus.CANCELLED;
    return existing;
  }
}

function futureIso(hoursFromNow: number): string {
  const date = new Date(Date.now() + hoursFromNow * 60 * 60 * 1000);
  date.setUTCMinutes(0, 0, 0);
  return date.toISOString();
}

describe("API integration tests", () => {
  let reservationRepo: InMemoryReservationRepository;
  let fakeIntervals: GenerationInterval[];
  let carbonClient: ICarbonIntensityClient;

  beforeEach(() => {
    const now = new Date();
    reservationRepo = new InMemoryReservationRepository();

    fakeIntervals = [
      {
        from: buildUtcIsoAtDayOffset(now, 0, 0, 0),
        to: buildUtcIsoAtDayOffset(now, 0, 0, 30),
        generationmix: [
          { fuel: "wind", perc: 40 },
          { fuel: "gas", perc: 60 },
        ],
      },
      {
        from: buildUtcIsoAtDayOffset(now, 1, 0, 0),
        to: buildUtcIsoAtDayOffset(now, 1, 0, 30),
        generationmix: [
          { fuel: "wind", perc: 30 },
          { fuel: "gas", perc: 70 },
        ],
      },
      {
        from: buildUtcIsoAtDayOffset(now, 1, 0, 30),
        to: buildUtcIsoAtDayOffset(now, 1, 1, 0),
        generationmix: [
          { fuel: "wind", perc: 30 },
          { fuel: "gas", perc: 70 },
        ],
      },
      {
        from: buildUtcIsoAtDayOffset(now, 1, 1, 0),
        to: buildUtcIsoAtDayOffset(now, 1, 1, 30),
        generationmix: [
          { fuel: "wind", perc: 80 },
          { fuel: "solar", perc: 10 },
          { fuel: "gas", perc: 10 },
        ],
      },
      {
        from: buildUtcIsoAtDayOffset(now, 1, 1, 30),
        to: buildUtcIsoAtDayOffset(now, 1, 2, 0),
        generationmix: [
          { fuel: "wind", perc: 85 },
          { fuel: "solar", perc: 5 },
          { fuel: "gas", perc: 10 },
        ],
      },
    ];

    carbonClient = {
      fetchGeneration: async () => fakeIntervals,
    };
  });

  function buildTestApp(customCarbonClient = carbonClient) {
    return createApp({
      carbonClient: customCarbonClient,
      chargerRepository: new InMemoryChargerRepository(),
      reservationRepository: reservationRepo,
    });
  }

  it("GET /api/health returns ok", async () => {
    const res = await request(buildTestApp()).get("/api/health");
    expect(res.status).toBe(200);
    expect(res.body.status).toBe("ok");
  });

  it("GET /api/energy/mix returns 3 days including partial/missing info", async () => {
    const res = await request(buildTestApp()).get("/api/energy/mix");
    expect(res.status).toBe(200);
    expect(res.body.days).toHaveLength(3);
    expect(res.body.days[0].cleanPercentage).toBe(40);
    expect(res.body.days[2].hasData).toBe(false);
    expect(res.body.isPartial).toBe(true);
    expect(res.body.timeline.length).toBeGreaterThan(0);
  });

  it("GET /api/energy/mix returns 502 when Carbon API is unreachable", async () => {
    const failingClient: ICarbonIntensityClient = {
      fetchGeneration: async () => {
        throw new AppError(502, "UPSTREAM_API_UNREACHABLE", "Upstream failed");
      },
    };

    const res = await request(buildTestApp(failingClient)).get(
      "/api/energy/mix",
    );
    expect(res.status).toBe(502);
    expect(res.body.error.code).toBe("UPSTREAM_API_UNREACHABLE");
  });

  it("GET /api/energy/optimal-window calculates best window and validates hours", async () => {
    const app = buildTestApp();

    const okRes = await request(app).get("/api/energy/optimal-window?hours=1");
    expect(okRes.status).toBe(200);
    expect(okRes.body.cleanPercentage).toBe(90);
    expect(okRes.body.durationHours).toBe(1);

    const badRes = await request(app).get("/api/energy/optimal-window?hours=7");
    expect(badRes.status).toBe(400);
    expect(badRes.body.error.code).toBe("VALIDATION_ERROR");

    const floatRes = await request(app).get(
      "/api/energy/optimal-window?hours=2.5",
    );
    expect(floatRes.status).toBe(400);

    const tooLongRes = await request(app).get(
      "/api/energy/optimal-window?hours=6",
    );
    expect(tooLongRes.status).toBe(503);
    expect(tooLongRes.body.error.code).toBe("INSUFFICIENT_FORECAST_DATA");
  });

  it("GET /api/chargers lists seeded chargers", async () => {
    const res = await request(buildTestApp()).get("/api/chargers");
    expect(res.status).toBe(200);
    expect(res.body.chargers).toHaveLength(2);
  });

  it("handles reservation creation, overlap conflicts, concurrent chargers, and cancellation", async () => {
    const app = buildTestApp();
    const start1 = futureIso(24);
    const overlappingStart = futureIso(25);
    const backToBackStart = futureIso(26);

    // 1. Create reservation on chg-1 (24h -> 26h)
    const created = await request(app).post("/api/reservations").send({
      chargerId: "chg-1",
      startTime: start1,
      durationHours: 2,
      note: "Morning charge",
    });
    expect(created.status).toBe(201);
    const reservationId = created.body.reservation.id as string;

    // 2. Overlapping reservation on the SAME charger fails with 409
    const conflict = await request(app).post("/api/reservations").send({
      chargerId: "chg-1",
      startTime: overlappingStart,
      durationHours: 2,
    });
    expect(conflict.status).toBe(409);
    expect(conflict.body.error.code).toBe("RESERVATION_CONFLICT");

    // 3. Same time on a DIFFERENT charger succeeds
    const otherCharger = await request(app).post("/api/reservations").send({
      chargerId: "chg-2",
      startTime: start1,
      durationHours: 2,
    });
    expect(otherCharger.status).toBe(201);

    // 4. Back-to-back booking right when the first ends succeeds
    const backToBack = await request(app).post("/api/reservations").send({
      chargerId: "chg-1",
      startTime: backToBackStart,
      durationHours: 1,
    });
    expect(backToBack.status).toBe(201);

    // 5. Cancel first reservation and re-book the freed slot
    const cancelled = await request(app).patch(
      `/api/reservations/${reservationId}/cancel`,
    );
    expect(cancelled.status).toBe(200);
    expect(cancelled.body.reservation.status).toBe("CANCELLED");

    const rebooked = await request(app).post("/api/reservations").send({
      chargerId: "chg-1",
      startTime: start1,
      durationHours: 2,
    });
    expect(rebooked.status).toBe(201);
  });

  it("returns 404 for unknown routes", async () => {
    const res = await request(buildTestApp()).get("/api/does-not-exist");
    expect(res.status).toBe(404);
    expect(res.body.error.code).toBe("NOT_FOUND");
  });
});
