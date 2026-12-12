export type FuelType =
  | "biomass"
  | "nuclear"
  | "hydro"
  | "wind"
  | "solar"
  | "imports"
  | "gas"
  | "coal"
  | "other";

export interface DayMix {
  date: string;
  averages: Partial<Record<FuelType, number>>;
  cleanPercentage: number;
  intervalCount: number;
  expectedIntervals: number;
  isPartial: boolean;
  hasData: boolean;
}

export interface TimelinePoint {
  from: string;
  to: string;
  cleanPercentage: number;
}

export interface EnergyMixResponse {
  days: DayMix[];
  timeline: TimelinePoint[];
  isPartial: boolean;
}

export interface OptimalWindowResponse {
  start: string;
  end: string;
  durationHours: number;
  cleanPercentage: number;
  isPartialForecast: boolean;
}

export interface Charger {
  id: string;
  code: string;
  name: string;
  location: string;
  powerKw: number;
  connector: string;
}

export type ReservationStatus = "ACTIVE" | "CANCELLED";

export interface Reservation {
  id: string;
  chargerId: string;
  charger: Charger;
  startTime: string;
  endTime: string;
  status: ReservationStatus;
  note: string | null;
  createdAt: string;
}

export interface CreateReservationPayload {
  chargerId: string;
  startTime: string;
  durationHours: number;
  note?: string;
}
