import { Request, Response } from "express";
import { z } from "zod";
import { EnergyMixService } from "../services/energyMixService";

const optimalWindowQuerySchema = z.object({
  hours: z.coerce
    .number()
    .int("hours must be an integer")
    .min(1, "hours must be at least 1")
    .max(6, "hours must be at most 6"),
});

export class EnergyController {
  constructor(private readonly energyMixService: EnergyMixService) {}

  getMix = async (_req: Request, res: Response): Promise<void> => {
    const result = await this.energyMixService.getThreeDayMix();
    res.json(result);
  };

  getOptimalWindow = async (req: Request, res: Response): Promise<void> => {
    const { hours } = optimalWindowQuerySchema.parse(req.query);
    const result = await this.energyMixService.getOptimalWindow(hours);
    res.json(result);
  };
}
