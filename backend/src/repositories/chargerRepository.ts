import { Charger } from "@prisma/client";
import { prisma } from "../db/prisma";

export interface IChargerRepository {
  findAll(): Promise<Charger[]>;
  findById(id: string): Promise<Charger | null>;
}

export class ChargerRepository implements IChargerRepository {
  async findAll(): Promise<Charger[]> {
    return prisma.charger.findMany({
      orderBy: { code: "asc" },
    });
  }

  async findById(id: string): Promise<Charger | null> {
    return prisma.charger.findUnique({
      where: { id },
    });
  }
}
