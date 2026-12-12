export const CLEAN_FUELS = [
  "biomass",
  "nuclear",
  "hydro",
  "wind",
  "solar",
] as const;

export const ALL_FUELS = [
  "biomass",
  "nuclear",
  "hydro",
  "wind",
  "solar",
  "imports",
  "gas",
  "coal",
  "other",
] as const;

export type FuelType = (typeof ALL_FUELS)[number];

export interface GenerationMixItem {
  fuel: FuelType;
  perc: number;
}

export interface GenerationInterval {
  from: string;
  to: string;
  generationmix: GenerationMixItem[];
}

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
