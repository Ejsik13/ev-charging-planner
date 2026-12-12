import { ReservationStatus } from "@prisma/client";
import { Request, Response } from "express";
import { z } from "zod";
import { ReservationService } from "../services/reservationService";

const listReservationsQuerySchema = z.object({
  chargerId: z.string().min(1).optional(),
  status: z.enum(["ACTIVE", "CANCELLED", "ALL"]).default("ACTIVE"),
});

const createReservationBodySchema = z.object({
  chargerId: z.string().trim().min(1, "chargerId is required"),
  startTime: z
    .string()
    .refine(
      (value) => !Number.isNaN(Date.parse(value)),
      "startTime must be a valid ISO date",
    ),
  durationHours: z.coerce
    .number()
    .int("durationHours must be a whole number")
    .min(1, "durationHours must be at least 1")
    .max(6, "durationHours must be at most 6"),
  note: z
    .string()
    .trim()
    .max(200, "note cannot exceed 200 characters")
    .optional()
    .transform((val) => (val && val.length > 0 ? val : undefined)),
});

const reservationIdParamsSchema = z.object({
  id: z.string().trim().min(1, "Reservation id is required"),
});

export class ReservationController {
  constructor(private readonly reservationService: ReservationService) {}

  list = async (req: Request, res: Response): Promise<void> => {
    const { chargerId, status } = listReservationsQuerySchema.parse(req.query);
    const reservations = await this.reservationService.listReservations({
      chargerId,
      status: status === "ALL" ? undefined : (status as ReservationStatus),
    });
    res.json({ reservations });
  };

  create = async (req: Request, res: Response): Promise<void> => {
    const body = createReservationBodySchema.parse(req.body);
    const reservation = await this.reservationService.createReservation({
      chargerId: body.chargerId,
      startTime: new Date(body.startTime),
      durationHours: body.durationHours,
      note: body.note,
    });
    res.status(201).json({ reservation });
  };

  cancel = async (req: Request, res: Response): Promise<void> => {
    const { id } = reservationIdParamsSchema.parse(req.params);
    const reservation = await this.reservationService.cancelReservation(id);
    res.json({ reservation });
  };
}
