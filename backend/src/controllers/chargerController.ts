import { Request, Response } from "express";
import { ChargerService } from "../services/chargerService";

export class ChargerController {
  constructor(private readonly chargerService: ChargerService) {}

  list = async (_req: Request, res: Response): Promise<void> => {
    const chargers = await this.chargerService.listChargers();
    res.json({ chargers });
  };
}
