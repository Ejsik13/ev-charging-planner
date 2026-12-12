import { Router } from "express";
import { ChargerController } from "../controllers/chargerController";
import { EnergyController } from "../controllers/energyController";
import { ReservationController } from "../controllers/reservationController";
import { createChargerRouter } from "./chargerRoutes";
import { createEnergyRouter } from "./energyRoutes";
import { createReservationRouter } from "./reservationRoutes";

export interface ApiControllers {
  energyController: EnergyController;
  chargerController: ChargerController;
  reservationController: ReservationController;
}

export function createApiRouter(controllers: ApiControllers): Router {
  const router = Router();

  router.get("/health", (_req, res) => {
    res.json({ status: "ok", timestamp: new Date().toISOString() });
  });

  router.use("/energy", createEnergyRouter(controllers.energyController));
  router.use("/chargers", createChargerRouter(controllers.chargerController));
  router.use(
    "/reservations",
    createReservationRouter(controllers.reservationController),
  );

  return router;
}
