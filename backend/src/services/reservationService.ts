import { ReservationStatus } from "@prisma/client";
import { AppError } from "../errors/appError";
import {
  IReservationRepository,
  ReservationFilter,
  ReservationWithCharger,
} from "../repositories/reservationRepository";

export interface CreateReservationInput {
  chargerId: string;
  startTime: Date;
  durationHours: number;
  note?: string;
}

const MS_PER_HOUR = 60 * 60 * 1000;

export class ReservationService {
  constructor(private readonly reservationRepository: IReservationRepository) {}

  async listReservations(
    filter: ReservationFilter = {},
  ): Promise<ReservationWithCharger[]> {
    return this.reservationRepository.findAll(filter);
  }

  async createReservation(
    input: CreateReservationInput,
    now = new Date(),
  ): Promise<ReservationWithCharger> {
    if (Number.isNaN(input.startTime.getTime())) {
      throw new AppError(
        400,
        "INVALID_START_TIME",
        "Start time is not a valid date",
      );
    }

    if (input.startTime.getTime() < now.getTime()) {
      throw new AppError(
        400,
        "START_TIME_IN_PAST",
        "Reservation cannot start in the past",
      );
    }

    if (
      !Number.isInteger(input.durationHours) ||
      input.durationHours < 1 ||
      input.durationHours > 6
    ) {
      throw new AppError(
        400,
        "INVALID_DURATION",
        "Duration must be a whole number between 1 and 6 hours",
      );
    }

    const endTime = new Date(
      input.startTime.getTime() + input.durationHours * MS_PER_HOUR,
    );

    return this.reservationRepository.createWithOverlapCheck({
      chargerId: input.chargerId,
      startTime: input.startTime,
      endTime,
      note: input.note,
    });
  }

  async cancelReservation(id: string): Promise<ReservationWithCharger> {
    const existing = await this.reservationRepository.findById(id);

    if (!existing) {
      throw new AppError(404, "RESERVATION_NOT_FOUND", "Reservation not found");
    }

    if (existing.status === ReservationStatus.CANCELLED) {
      throw new AppError(
        409,
        "RESERVATION_ALREADY_CANCELLED",
        "Reservation is already cancelled",
      );
    }

    return this.reservationRepository.cancel(id);
  }
}
