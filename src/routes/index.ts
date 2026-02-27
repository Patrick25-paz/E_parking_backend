import { Router } from "express";
import type { RequestHandler } from "express";
import { authRoutes } from "./authRoutes";
import { managerRoutes } from "./managerRoutes";
import { guardRoutes } from "./guardRoutes";
import { subscriberRoutes } from "./subscriberRoutes";

export function apiRoutes(): Router {
    const router = Router();

    const health: RequestHandler = (_req, res) => res.json({ ok: true });
    router.get("/health", health);
    router.use("/auth", authRoutes());
    router.use("/manager", managerRoutes());
    router.use("/guard", guardRoutes());
    router.use("/subscriber", subscriberRoutes());

    return router;
}
