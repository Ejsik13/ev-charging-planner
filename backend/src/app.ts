import cors from "cors";
import express, { Express } from "express";
import helmet from "helmet";
import {
  CarbonIntensityClient,
  ICarbonIntensityClient,
} from "./clients/carbonIntensityClient";
import { env } from "./config/env";
import { ChargerController } from "./controllers/chargerController";
import { EnergyController } from "./controllers/energyController";
import { ReservationController } from "./controllers/reservationController";
import { errorHandler } from "./middleware/errorHandler";
import { notFoundHandler } from "./middleware/notFound";
import {
  ChargerRepository,
  IChargerRepository,
} from "./repositories/chargerRepository";
import {
  IReservationRepository,
  ReservationRepository,
} from "./repositories/reservationRepository";
import { createApiRouter } from "./routes";
import { ChargerService } from "./services/chargerService";
import { EnergyMixService } from "./services/energyMixService";
import { ReservationService } from "./services/reservationService";

export interface AppDependencies {
  carbonClient?: ICarbonIntensityClient;
  chargerRepository?: IChargerRepository;
  reservationRepository?: IReservationRepository;
}

export function createApp(deps: AppDependencies = {}): Express {
  const app = express();

  const allowedOrigins = env.CORS_ORIGIN.split(",").map((origin) =>
    origin.trim(),
  );

  app.use(helmet());
  app.use(
    cors({
      origin: allowedOrigins.includes("*") ? true : allowedOrigins,
    }),
  );
  app.use(express.json());

  const carbonClient = deps.carbonClient ?? new CarbonIntensityClient();
  const chargerRepository = deps.chargerRepository ?? new ChargerRepository();
  const reservationRepository =
    deps.reservationRepository ?? new ReservationRepository();

  const energyMixService = new EnergyMixService(carbonClient);
  const chargerService = new ChargerService(chargerRepository);
  const reservationService = new ReservationService(reservationRepository);

  const apiRouter = createApiRouter({
    energyController: new EnergyController(energyMixService),
    chargerController: new ChargerController(chargerService),
    reservationController: new ReservationController(reservationService),
  });

  app.use("/api", apiRouter);
  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
