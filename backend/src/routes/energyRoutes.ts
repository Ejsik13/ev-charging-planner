import { Router } from "express";
import { EnergyController } from "../controllers/energyController";

export function createEnergyRouter(controller: EnergyController): Router {
  const router = Router();
  router.get("/mix", controller.getMix);
  router.get("/optimal-window", controller.getOptimalWindow);
  return router;
}
