import { Router } from "express";
import { authenticate } from "../middlewares/authenticate";
import { guardOnly, guardOrManager } from "../middlewares/roleMiddlewares";
import { GuardController } from "../controllers/guardController";
import { GuardService } from "../services/guardService";
import { SubscriberRepository } from "../repositories/subscriberRepository";
import { ParkingEventRepository } from "../repositories/parkingEventRepository";
import { TransactionRepository } from "../repositories/transactionRepository";

export function guardRoutes(): Router {
    const router = Router();

    const subscriberRepo = new SubscriberRepository();
    const parkingRepo = new ParkingEventRepository();
    const txRepo = new TransactionRepository();
    const guardService = new GuardService(subscriberRepo, parkingRepo, txRepo);
    const controller = new GuardController(guardService);

    router.use(authenticate);

    // Guard-only routes
    router.post("/check", guardOnly, controller.check);
    router.post("/parking-events", guardOnly, controller.createParkingEvent);
    router.post("/payments", guardOnly, controller.recordPayment);
    router.get("/today/count", guardOnly, controller.todayCount);
    router.get("/today/revenue", guardOnly, controller.todayRevenue);

    // MoMo payment routes — accessible to GUARD and MANAGER
    router.post("/momo/initiate", guardOrManager, controller.initiateMomoPayment);
    router.post("/momo/confirm", guardOrManager, controller.confirmMomoPayment);

    return router;
}

