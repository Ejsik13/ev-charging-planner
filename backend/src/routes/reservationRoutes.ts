import { Router } from "express";
import { ReservationController } from "../controllers/reservationController";

export function createReservationRouter(
  controller: ReservationController,
): Router {
  const router = Router();
  router.get("/", controller.list);
  router.post("/", controller.create);
  router.patch("/:id/cancel", controller.cancel);
  return router;
}
