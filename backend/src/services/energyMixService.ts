import { ICarbonIntensityClient } from "../clients/carbonIntensityClient";
import { AppError } from "../errors/appError";
import { EnergyMixResponse, OptimalWindowResponse } from "../types/energy";
import {
  buildCleanTimeline,
  buildUtcIsoAtDayOffset,
  computeDailyMixes,
  EXPECTED_DAILY_INTERVALS,
  findOptimalWindow,
  getTargetDates,
} from "../utils/energyCalculations";

export class EnergyMixService {
  constructor(private readonly carbonClient: ICarbonIntensityClient) {}

  async getThreeDayMix(now = new Date()): Promise<EnergyMixResponse> {
    const targetDates = getTargetDates(now, 0, 3);
    const fromIso = buildUtcIsoAtDayOffset(now, 0, 0, 0);
    const toIso = buildUtcIsoAtDayOffset(now, 3, 0, 0);

    const intervals = await this.carbonClient.fetchGeneration(fromIso, toIso);
    const days = computeDailyMixes(intervals, targetDates);
    const timeline = buildCleanTimeline(intervals, targetDates);
    const isPartial = days.some((day) => day.isPartial);

    return { days, timeline, isPartial };
  }

  async getOptimalWindow(
    durationHours: number,
    now = new Date(),
  ): Promise<OptimalWindowResponse> {
    const targetDates = getTargetDates(now, 1, 2);
    const targetSet = new Set(targetDates);
    const fromIso = buildUtcIsoAtDayOffset(now, 1, 0, 0);
    const toIso = buildUtcIsoAtDayOffset(now, 3, 0, 0);

    const rawIntervals = await this.carbonClient.fetchGeneration(
      fromIso,
      toIso,
    );
    const forecastIntervals = rawIntervals.filter((interval) =>
      targetSet.has(interval.from.slice(0, 10)),
    );

    const match = findOptimalWindow(forecastIntervals, durationHours);
    if (!match) {
      throw new AppError(
        503,
        "INSUFFICIENT_FORECAST_DATA",
        "Not enough contiguous forecast data available for the requested duration",
      );
    }

    const expectedTwoDayIntervals = EXPECTED_DAILY_INTERVALS * 2;
    const isPartialForecast =
      forecastIntervals.length < expectedTwoDayIntervals;

    return {
      start: match.start,
      end: match.end,
      durationHours,
      cleanPercentage: match.cleanPercentage,
      isPartialForecast,
    };
  }
}
