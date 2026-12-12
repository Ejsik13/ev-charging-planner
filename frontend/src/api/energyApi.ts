import type { EnergyMixResponse, OptimalWindowResponse } from "../types/api";
import { apiRequest } from "./httpClient";

export function fetchEnergyMix(
  signal?: AbortSignal,
): Promise<EnergyMixResponse> {
  return apiRequest<EnergyMixResponse>("/api/energy/mix", { signal });
}

export function fetchOptimalWindow(
  hours: number,
  signal?: AbortSignal,
): Promise<OptimalWindowResponse> {
  return apiRequest<OptimalWindowResponse>(
    `/api/energy/optimal-window?hours=${hours}`,
    {
      signal,
    },
  );
}
