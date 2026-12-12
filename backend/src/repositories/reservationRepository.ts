import { Charger, Reservation, ReservationStatus } from "@prisma/client";
import { prisma } from "../db/prisma";
import { AppError } from "../errors/appError";

export type ReservationWithCharger = Reservation & { charger: Charger };

export interface ReservationFilter {
  chargerId?: string;
  status?: ReservationStatus;
}

export interface CreateReservationRecord {
  chargerId: string;
  startTime: Date;
  endTime: Date;
  note?: string;
}

export interface IReservationRepository {
  findAll(filter?: ReservationFilter): Promise<ReservationWithCharger[]>;
  findById(id: string): Promise<ReservationWithCharger | null>;
  createWithOverlapCheck(
    input: CreateReservationRecord,
  ): Promise<ReservationWithCharger>;
  cancel(id: string): Promise<ReservationWithCharger>;
}

export class ReservationRepository implements IReservationRepository {
  async findAll(
    filter: ReservationFilter = {},
  ): Promise<ReservationWithCharger[]> {
    return prisma.reservation.findMany({
      where: {
        ...(filter.chargerId ? { chargerId: filter.chargerId } : {}),
        ...(filter.status ? { status: filter.status } : {}),
      },
      include: { charger: true },
      orderBy: { startTime: "asc" },
    });
  }

  async findById(id: string): Promise<ReservationWithCharger | null> {
    return prisma.reservation.findUnique({
      where: { id },
      include: { charger: true },
    });
  }

  async createWithOverlapCheck(
    input: CreateReservationRecord,
  ): Promise<ReservationWithCharger> {
    return prisma.$transaction(async (tx) => {
      // Lock the charger row to prevent concurrent overlapping bookings
      const locked = await tx.$queryRaw<Array<{ id: string }>>`
        SELECT id FROM chargers WHERE id = ${input.chargerId} FOR UPDATE
      `;

      if (locked.length === 0) {
        throw new AppError(
          404,
          "CHARGER_NOT_FOUND",
          "Selected charger does not exist",
        );
      }

      const conflicting = await tx.reservation.findFirst({
        where: {
          chargerId: input.chargerId,
          status: ReservationStatus.ACTIVE,
          startTime: { lt: input.endTime },
          endTime: { gt: input.startTime },
        },
        select: {
          id: true,
          startTime: true,
          endTime: true,
        },
      });

      if (conflicting) {
        throw new AppError(
          409,
          "RESERVATION_CONFLICT",
          "Selected charger is already reserved during this time window",
          {
            conflictingStart: conflicting.startTime.toISOString(),
            conflictingEnd: conflicting.endTime.toISOString(),
          },
        );
      }

      return tx.reservation.create({
        data: {
          chargerId: input.chargerId,
          startTime: input.startTime,
          endTime: input.endTime,
          note: input.note ?? null,
        },
        include: { charger: true },
      });
    });
  }

  async cancel(id: string): Promise<ReservationWithCharger> {
    return prisma.reservation.update({
      where: { id },
      data: { status: ReservationStatus.CANCELLED },
      include: { charger: true },
    });
  }
}
