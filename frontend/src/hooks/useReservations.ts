import { useCallback, useEffect, useState } from "react";
import { fetchChargers } from "../api/chargerApi";
import {
  cancelReservation as apiCancelReservation,
  createReservation as apiCreateReservation,
  fetchReservations,
} from "../api/reservationApi";
import type {
  Charger,
  CreateReservationPayload,
  Reservation,
} from "../types/api";

export function useReservations() {
  const [chargers, setChargers] = useState<Charger[]>([]);
  const [reservations, setReservations] = useState<Reservation[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<unknown>(null);
  const [submitting, setSubmitting] = useState(false);
  const [cancellingId, setCancellingId] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    const controller = new AbortController();

    Promise.all([
      fetchChargers(controller.signal),
      fetchReservations({ status: "ALL" }, controller.signal),
    ])
      .then(([chargersList, reservationsList]) => {
        setChargers(chargersList);
        setReservations(reservationsList);
        setError(null);
      })
      .catch((err: unknown) => {
        if (err instanceof DOMException && err.name === "AbortError") return;
        setError(err);
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      });

    return () => controller.abort();
  }, [reloadKey]);

  const refetch = useCallback(() => {
    setLoading(true);
    setError(null);
    setReloadKey((k) => k + 1);
  }, []);

  const create = useCallback(async (payload: CreateReservationPayload) => {
    setSubmitting(true);
    try {
      const created = await apiCreateReservation(payload);
      setReservations((prev) =>
        [...prev, created].sort(
          (a, b) => Date.parse(a.startTime) - Date.parse(b.startTime),
        ),
      );
      return created;
    } finally {
      setSubmitting(false);
    }
  }, []);

  const cancel = useCallback(async (id: string) => {
    setCancellingId(id);
    try {
      const updated = await apiCancelReservation(id);
      setReservations((prev) =>
        prev.map((item) => (item.id === id ? updated : item)),
      );
      return updated;
    } finally {
      setCancellingId(null);
    }
  }, []);

  return {
    chargers,
    reservations,
    loading,
    error,
    submitting,
    cancellingId,
    refetch,
    create,
    cancel,
  };
}
