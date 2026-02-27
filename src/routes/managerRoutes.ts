import { Router } from "express";
import { authenticate } from "../middlewares/authenticate";
import { managerOnly } from "../middlewares/roleMiddlewares";
import { ManagerController } from "../controllers/managerController";
import { ManagerService } from "../services/managerService";
import { SubscriberRepository } from "../repositories/subscriberRepository";
import { UserRepository } from "../repositories/userRepository";
import { ParkingEventRepository } from "../repositories/parkingEventRepository";

export function managerRoutes(): Router {
    const router = Router();

    const userRepo = new UserRepository();
    const subscriberRepo = new SubscriberRepository();
    const parkingRepo = new ParkingEventRepository();
    const managerService = new ManagerService(userRepo, subscriberRepo, parkingRepo);
    const controller = new ManagerController(managerService);

    router.use(authenticate);
    router.use(managerOnly);

    router.post("/subscribers", controller.createMonthlySubscriber);
    router.get("/subscribers", controller.listSubscribers);
    router.put("/subscribers/:userId/subscription", controller.updateSubscription);
    router.get("/dashboard", controller.getDashboardSummary);
    router.get("/reports/today", controller.getTodayReport);
    router.get("/reports/subscriptions", controller.getSubscriptionsReport);
    router.get("/reports/payments", controller.getCompletedPaymentsReport);
    router.post("/subscriptions/renewal-confirm", controller.confirmRenewal);


    return router;
}
