import { Charger } from "@prisma/client";
import { IChargerRepository } from "../repositories/chargerRepository";

export class ChargerService {
  constructor(private readonly chargerRepository: IChargerRepository) {}

  async listChargers(): Promise<Charger[]> {
    return this.chargerRepository.findAll();
  }
}
