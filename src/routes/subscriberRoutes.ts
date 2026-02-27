import { Router } from "express";
import { authenticate } from "../middlewares/authenticate";
import { subscriberOnly } from "../middlewares/roleMiddlewares";
import { SubscriberController } from "../controllers/subscriberController";
import { SubscriberService } from "../services/subscriberService";
import { SubscriberRepository } from "../repositories/subscriberRepository";
import { TransactionRepository } from "../repositories/transactionRepository";

export function subscriberRoutes(): Router {
    const router = Router();

    const subscriberRepo = new SubscriberRepository();
    const txRepo = new TransactionRepository();
    const subscriberService = new SubscriberService(subscriberRepo, txRepo);
    const controller = new SubscriberController(subscriberService);

    router.use(authenticate);
    router.use(subscriberOnly);

    router.get("/status", controller.getStatus);
    router.post("/renew", controller.renew);

    return router;
}
