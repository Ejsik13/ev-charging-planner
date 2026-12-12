import { z } from "zod";
import { env } from "../config/env";
import { AppError } from "../errors/appError";
import { ALL_FUELS, GenerationInterval } from "../types/energy";

const generationMixItemSchema = z.object({
  fuel: z.enum(ALL_FUELS),
  perc: z.number(),
});

const generationIntervalSchema = z.object({
  from: z.string(),
  to: z.string(),
  generationmix: z.array(generationMixItemSchema),
});

const carbonApiResponseSchema = z.object({
  data: z.array(generationIntervalSchema),
});

export interface ICarbonIntensityClient {
  fetchGeneration(
    fromIso: string,
    toIso: string,
  ): Promise<GenerationInterval[]>;
}

export class CarbonIntensityClient implements ICarbonIntensityClient {
  private readonly baseUrl: string;
  private readonly timeoutMs: number;

  constructor(baseUrl = env.CARBON_API_BASE_URL, timeoutMs = 10_000) {
    this.baseUrl = baseUrl.replace(/\/+$/, "");
    this.timeoutMs = timeoutMs;
  }

  async fetchGeneration(
    fromIso: string,
    toIso: string,
  ): Promise<GenerationInterval[]> {
    const url = `${this.baseUrl}/generation/${fromIso}/${toIso}`;

    let response: Response;
    try {
      response = await fetch(url, {
        headers: { Accept: "application/json" },
        signal: AbortSignal.timeout(this.timeoutMs),
      });
    } catch (error) {
      throw new AppError(
        502,
        "UPSTREAM_API_UNREACHABLE",
        "Failed to reach Carbon Intensity API",
        error instanceof Error ? error.message : undefined,
      );
    }

    if (!response.ok) {
      throw new AppError(
        502,
        "UPSTREAM_API_ERROR",
        `Carbon Intensity API responded with status ${response.status}`,
      );
    }

    const payload: unknown = await response.json();
    const parsed = carbonApiResponseSchema.safeParse(payload);

    if (!parsed.success) {
      throw new AppError(
        502,
        "UPSTREAM_INVALID_PAYLOAD",
        "Carbon Intensity API returned unexpected data format",
      );
    }

    return parsed.data.data;
  }
}
