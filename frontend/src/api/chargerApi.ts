import type { Charger } from "../types/api";
import { apiRequest } from "./httpClient";

interface ChargersResponse {
  chargers: Charger[];
}

export async function fetchChargers(signal?: AbortSignal): Promise<Charger[]> {
  const data = await apiRequest<ChargersResponse>("/api/chargers", { signal });
  return data.chargers;
}
