import type {
  CreateReservationPayload,
  Reservation,
  ReservationStatus,
} from "../types/api";
import { apiRequest } from "./httpClient";

interface ReservationsResponse {
  reservations: Reservation[];
}

interface SingleReservationResponse {
  reservation: Reservation;
}

export async function fetchReservations(
  params: { chargerId?: string; status?: ReservationStatus | "ALL" } = {},
  signal?: AbortSignal,
): Promise<Reservation[]> {
  const query = new URLSearchParams();
  if (params.chargerId) query.set("chargerId", params.chargerId);
  if (params.status) query.set("status", params.status);

  const suffix = query.toString() ? `?${query.toString()}` : "";
  const data = await apiRequest<ReservationsResponse>(
    `/api/reservations${suffix}`,
    {
      signal,
    },
  );
  return data.reservations;
}

export async function createReservation(
  payload: CreateReservationPayload,
): Promise<Reservation> {
  const data = await apiRequest<SingleReservationResponse>(
    "/api/reservations",
    {
      method: "POST",
      body: JSON.stringify(payload),
    },
  );
  return data.reservation;
}

export async function cancelReservation(id: string): Promise<Reservation> {
  const data = await apiRequest<SingleReservationResponse>(
    `/api/reservations/${encodeURIComponent(id)}/cancel`,
    { method: "PATCH" },
  );
  return data.reservation;
}
