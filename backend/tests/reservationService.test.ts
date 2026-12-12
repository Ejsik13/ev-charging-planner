import { Charger, ReservationStatus } from "@prisma/client";
import { describe, expect, it, vi } from "vitest";
import { AppError } from "../src/errors/appError";
import {
  CreateReservationRecord,
  IReservationRepository,
  ReservationWithCharger,
} from "../src/repositories/reservationRepository";
import { ReservationService } from "../src/services/reservationService";

const mockCharger: Charger = {
  id: "charger-1",
  code: "UK-LON-01",
  name: "Canary Wharf Fast A1",
  location: "London",
  powerKw: 22,
  connector: "Type 2",
  createdAt: new Date("2026-01-01T00:00:00Z"),
};

function createMockRepo(
  overrides: Partial<IReservationRepository> = {},
): IReservationRepository {
  return {
    findAll: vi.fn(async () => []),
    findById: vi.fn(async () => null),
    createWithOverlapCheck: vi.fn(async (input: CreateReservationRecord) => ({
      id: "res-1",
      chargerId: input.chargerId,
      charger: mockCharger,
      startTime: input.startTime,
      endTime: input.endTime,
      status: ReservationStatus.ACTIVE,
      note: input.note ?? null,
      createdAt: new Date(),
    })),
    cancel: vi.fn(async (id: string) => ({
      id,
      chargerId: mockCharger.id,
      charger: mockCharger,
      startTime: new Date("2026-05-10T10:00:00Z"),
      endTime: new Date("2026-05-10T12:00:00Z"),
      status: ReservationStatus.CANCELLED,
      note: null,
      createdAt: new Date(),
    })),
    ...overrides,
  };
}

describe("ReservationService", () => {
  const now = new Date("2026-05-10T09:00:00Z");

  it("calculates endTime from startTime and durationHours", async () => {
    const repo = createMockRepo();
    const service = new ReservationService(repo);

    const startTime = new Date("2026-05-10T10:00:00Z");
    const created = await service.createReservation(
      { chargerId: "charger-1", startTime, durationHours: 3, note: "Trip" },
      now,
    );

    expect(created.endTime.toISOString()).toBe("2026-05-10T13:00:00.000Z");
    expect(repo.createWithOverlapCheck).toHaveBeenCalledWith({
      chargerId: "charger-1",
      startTime,
      endTime: new Date("2026-05-10T13:00:00.000Z"),
      note: "Trip",
    });
  });

  it("rejects reservations starting in the past", async () => {
    const service = new ReservationService(createMockRepo());
    const pastDate = new Date("2026-05-10T08:59:00Z");

    await expect(
      service.createReservation(
        { chargerId: "charger-1", startTime: pastDate, durationHours: 2 },
        now,
      ),
    ).rejects.toMatchObject({
      statusCode: 400,
      code: "START_TIME_IN_PAST",
    });
  });

  it("rejects durations outside 1-6 full hours", async () => {
    const service = new ReservationService(createMockRepo());
    const futureDate = new Date("2026-05-10T12:00:00Z");

    for (const invalidHours of [0, 7, 2.5, -1]) {
      await expect(
        service.createReservation(
          {
            chargerId: "charger-1",
            startTime: futureDate,
            durationHours: invalidHours,
          },
          now,
        ),
      ).rejects.toBeInstanceOf(AppError);
    }
  });

  it("throws 404 when cancelling a missing reservation", async () => {
    const service = new ReservationService(createMockRepo());

    await expect(service.cancelReservation("unknown-id")).rejects.toMatchObject(
      {
        statusCode: 404,
        code: "RESERVATION_NOT_FOUND",
      },
    );
  });

  it("throws 409 when cancelling an already cancelled reservation", async () => {
    const cancelledRecord: ReservationWithCharger = {
      id: "res-1",
      chargerId: mockCharger.id,
      charger: mockCharger,
      startTime: new Date("2026-05-10T10:00:00Z"),
      endTime: new Date("2026-05-10T12:00:00Z"),
      status: ReservationStatus.CANCELLED,
      note: null,
      createdAt: new Date(),
    };

    const service = new ReservationService(
      createMockRepo({ findById: vi.fn(async () => cancelledRecord) }),
    );

    await expect(service.cancelReservation("res-1")).rejects.toMatchObject({
      statusCode: 409,
      code: "RESERVATION_ALREADY_CANCELLED",
    });
  });
});
