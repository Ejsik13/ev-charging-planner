import { Router } from "express";
import { ChargerController } from "../controllers/chargerController";

export function createChargerRouter(controller: ChargerController): Router {
  const router = Router();
  router.get("/", controller.list);
  return router;
}
