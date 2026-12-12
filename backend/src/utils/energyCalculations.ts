import {
  CLEAN_FUELS,
  DayMix,
  FuelType,
  GenerationInterval,
  TimelinePoint,
} from "../types/energy";

const CLEAN_FUEL_SET = new Set<string>(CLEAN_FUELS);
export const EXPECTED_DAILY_INTERVALS = 48;

export function roundToTwo(value: number): number {
  return Math.round(value * 100) / 100;
}

export function formatUtcDateOnly(date: Date): string {
  return date.toISOString().slice(0, 10);
}

export function buildUtcIsoAtDayOffset(
  baseDate: Date,
  offsetDays: number,
  hours = 0,
  minutes = 0,
): string {
  const utc = new Date(
    Date.UTC(
      baseDate.getUTCFullYear(),
      baseDate.getUTCMonth(),
      baseDate.getUTCDate() + offsetDays,
      hours,
      minutes,
      0,
      0,
    ),
  );
  return utc.toISOString().slice(0, 16) + "Z";
}

export function getTargetDates(
  baseDate: Date,
  startOffset: number,
  count: number,
): string[] {
  const dates: string[] = [];
  for (let i = 0; i < count; i++) {
    const iso = buildUtcIsoAtDayOffset(baseDate, startOffset + i, 0, 0);
    dates.push(iso.slice(0, 10));
  }
  return dates;
}

export function calculateCleanShare(interval: GenerationInterval): number {
  let sum = 0;
  for (const item of interval.generationmix) {
    if (CLEAN_FUEL_SET.has(item.fuel)) {
      sum += item.perc;
    }
  }
  return sum;
}

export function sortAndDeduplicateIntervals(
  intervals: GenerationInterval[],
): GenerationInterval[] {
  const byFrom = new Map<string, GenerationInterval>();
  for (const interval of intervals) {
    byFrom.set(interval.from, interval);
  }
  return Array.from(byFrom.values()).sort(
    (a, b) => Date.parse(a.from) - Date.parse(b.from),
  );
}

export function computeDailyMixes(
  intervals: GenerationInterval[],
  targetDates: string[],
): DayMix[] {
  const targetSet = new Set(targetDates);
  const grouped = new Map<string, GenerationInterval[]>();

  for (const interval of sortAndDeduplicateIntervals(intervals)) {
    const date = interval.from.slice(0, 10);
    if (!targetSet.has(date)) continue;

    const bucket = grouped.get(date);
    if (bucket) {
      bucket.push(interval);
    } else {
      grouped.set(date, [interval]);
    }
  }

  return targetDates.map((date) => {
    const dayIntervals = grouped.get(date) ?? [];
    const intervalCount = dayIntervals.length;

    if (intervalCount === 0) {
      return {
        date,
        averages: {},
        cleanPercentage: 0,
        intervalCount: 0,
        expectedIntervals: EXPECTED_DAILY_INTERVALS,
        isPartial: true,
        hasData: false,
      };
    }

    const fuelSums: Partial<Record<FuelType, number>> = {};
    for (const interval of dayIntervals) {
      for (const item of interval.generationmix) {
        fuelSums[item.fuel] = (fuelSums[item.fuel] ?? 0) + item.perc;
      }
    }

    const averages: Partial<Record<FuelType, number>> = {};
    let cleanTotal = 0;

    for (const [fuel, sum] of Object.entries(fuelSums) as Array<
      [FuelType, number]
    >) {
      const avg = sum / intervalCount;
      averages[fuel] = roundToTwo(avg);
      if (CLEAN_FUEL_SET.has(fuel)) {
        cleanTotal += avg;
      }
    }

    return {
      date,
      averages,
      cleanPercentage: roundToTwo(cleanTotal),
      intervalCount,
      expectedIntervals: EXPECTED_DAILY_INTERVALS,
      isPartial: intervalCount < EXPECTED_DAILY_INTERVALS,
      hasData: true,
    };
  });
}

export function buildCleanTimeline(
  intervals: GenerationInterval[],
  targetDates: string[],
): TimelinePoint[] {
  const targetSet = new Set(targetDates);
  return sortAndDeduplicateIntervals(intervals)
    .filter((interval) => targetSet.has(interval.from.slice(0, 10)))
    .map((interval) => ({
      from: interval.from,
      to: interval.to,
      cleanPercentage: roundToTwo(calculateCleanShare(interval)),
    }));
}

export interface WindowMatch {
  start: string;
  end: string;
  cleanPercentage: number;
}

export function findOptimalWindow(
  intervals: GenerationInterval[],
  durationHours: number,
): WindowMatch | null {
  const slotsNeeded = durationHours * 2;
  const sorted = sortAndDeduplicateIntervals(intervals);

  if (sorted.length < slotsNeeded) {
    return null;
  }

  // Split into contiguous segments so missing API slots do not create stretched windows
  const segments: GenerationInterval[][] = [];
  let currentSegment: GenerationInterval[] = [];

  for (const interval of sorted) {
    const prev = currentSegment[currentSegment.length - 1];
    if (!prev || Date.parse(prev.to) === Date.parse(interval.from)) {
      currentSegment.push(interval);
    } else {
      segments.push(currentSegment);
      currentSegment = [interval];
    }
  }
  if (currentSegment.length > 0) {
    segments.push(currentSegment);
  }

  let bestMatch: WindowMatch | null = null;
  let bestAvg = -1;

  for (const segment of segments) {
    if (segment.length < slotsNeeded) continue;

    const cleanShares = segment.map(calculateCleanShare);
    let windowSum = 0;

    for (let i = 0; i < slotsNeeded; i++) {
      windowSum += cleanShares[i] ?? 0;
    }

    const evaluateWindow = (startIdx: number, sum: number) => {
      const avg = sum / slotsNeeded;
      if (avg > bestAvg) {
        const startSlot = segment[startIdx];
        const endSlot = segment[startIdx + slotsNeeded - 1];
        if (startSlot && endSlot) {
          bestAvg = avg;
          bestMatch = {
            start: startSlot.from,
            end: endSlot.to,
            cleanPercentage: roundToTwo(avg),
          };
        }
      }
    };

    evaluateWindow(0, windowSum);

    for (let i = slotsNeeded; i < cleanShares.length; i++) {
      windowSum += (cleanShares[i] ?? 0) - (cleanShares[i - slotsNeeded] ?? 0);
      evaluateWindow(i - slotsNeeded + 1, windowSum);
    }
  }

  return bestMatch;
}
