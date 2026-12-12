import { describe, expect, it } from "vitest";
import { GenerationInterval } from "../src/types/energy";
import {
  calculateCleanShare,
  computeDailyMixes,
  findOptimalWindow,
} from "../src/utils/energyCalculations";

function makeInterval(
  from: string,
  to: string,
  mix: GenerationInterval["generationmix"],
): GenerationInterval {
  return { from, to, generationmix: mix };
}

describe("energyCalculations", () => {
  it("sums only clean energy sources", () => {
    const interval = makeInterval("2026-05-10T00:00Z", "2026-05-10T00:30Z", [
      { fuel: "biomass", perc: 5.5 },
      { fuel: "nuclear", perc: 15 },
      { fuel: "hydro", perc: 2.5 },
      { fuel: "wind", perc: 30 },
      { fuel: "solar", perc: 7 },
      { fuel: "gas", perc: 25 },
      { fuel: "coal", perc: 5 },
      { fuel: "imports", perc: 10 },
    ]);

    expect(calculateCleanShare(interval)).toBe(60);
  });

  it("computes averages per day and marks partial or missing days", () => {
    const intervals: GenerationInterval[] = [
      makeInterval("2026-05-10T00:00Z", "2026-05-10T00:30Z", [
        { fuel: "wind", perc: 40 },
        { fuel: "gas", perc: 60 },
      ]),
      makeInterval("2026-05-10T00:30Z", "2026-05-10T01:00Z", [
        { fuel: "wind", perc: 60 },
        { fuel: "gas", perc: 40 },
      ]),
      makeInterval("2026-05-11T00:00Z", "2026-05-11T00:30Z", [
        { fuel: "solar", perc: 80 },
        { fuel: "gas", perc: 20 },
      ]),
    ];

    const result = computeDailyMixes(intervals, [
      "2026-05-10",
      "2026-05-11",
      "2026-05-12",
    ]);

    expect(result).toHaveLength(3);

    expect(result[0]).toMatchObject({
      date: "2026-05-10",
      averages: { wind: 50, gas: 50 },
      cleanPercentage: 50,
      intervalCount: 2,
      isPartial: true,
      hasData: true,
    });

    expect(result[1]).toMatchObject({
      date: "2026-05-11",
      averages: { solar: 80, gas: 20 },
      cleanPercentage: 80,
      intervalCount: 1,
      isPartial: true,
      hasData: true,
    });

    expect(result[2]).toMatchObject({
      date: "2026-05-12",
      averages: {},
      cleanPercentage: 0,
      intervalCount: 0,
      isPartial: true,
      hasData: false,
    });
  });

  it("finds the optimal window crossing midnight", () => {
    const intervals: GenerationInterval[] = [
      makeInterval("2026-05-11T22:30Z", "2026-05-11T23:00Z", [
        { fuel: "wind", perc: 20 },
      ]),
      makeInterval("2026-05-11T23:00Z", "2026-05-11T23:30Z", [
        { fuel: "wind", perc: 80 },
      ]),
      makeInterval("2026-05-11T23:30Z", "2026-05-12T00:00Z", [
        { fuel: "wind", perc: 90 },
      ]),
      makeInterval("2026-05-12T00:00Z", "2026-05-12T00:30Z", [
        { fuel: "wind", perc: 95 },
      ]),
      makeInterval("2026-05-12T00:30Z", "2026-05-12T01:00Z", [
        { fuel: "wind", perc: 85 },
      ]),
      makeInterval("2026-05-12T01:00Z", "2026-05-12T01:30Z", [
        { fuel: "wind", perc: 30 },
      ]),
    ];

    const match = findOptimalWindow(intervals, 2);

    expect(match).toEqual({
      start: "2026-05-11T23:00Z",
      end: "2026-05-12T01:00Z",
      cleanPercentage: 87.5,
    });
  });

  it("does not bridge across gaps when API slots are missing", () => {
    const intervals: GenerationInterval[] = [
      makeInterval("2026-05-11T00:00Z", "2026-05-11T00:30Z", [
        { fuel: "wind", perc: 99 },
      ]),
      // Missing 00:30-01:00 slot
      makeInterval("2026-05-11T01:00Z", "2026-05-11T01:30Z", [
        { fuel: "wind", perc: 99 },
      ]),
      makeInterval("2026-05-11T01:30Z", "2026-05-11T02:00Z", [
        { fuel: "wind", perc: 50 },
      ]),
      makeInterval("2026-05-11T02:00Z", "2026-05-11T02:30Z", [
        { fuel: "wind", perc: 50 },
      ]),
    ];

    const match = findOptimalWindow(intervals, 1);

    expect(match).toEqual({
      start: "2026-05-11T01:00Z",
      end: "2026-05-11T02:00Z",
      cleanPercentage: 74.5,
    });
  });

  it("returns null when no contiguous segment fits the requested duration", () => {
    const intervals: GenerationInterval[] = [
      makeInterval("2026-05-11T00:00Z", "2026-05-11T00:30Z", [
        { fuel: "wind", perc: 80 },
      ]),
      makeInterval("2026-05-11T00:30Z", "2026-05-11T01:00Z", [
        { fuel: "wind", perc: 80 },
      ]),
    ];

    expect(findOptimalWindow(intervals, 2)).toBeNull();
  });
});
