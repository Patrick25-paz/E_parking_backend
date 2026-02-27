import { Router } from "express";
import { AuthController } from "../controllers/authController";
import { AuthService } from "../services/authService";
import { UserRepository } from "../repositories/userRepository";

export function authRoutes(): Router {
    const router = Router();

    const userRepo = new UserRepository();
    const authService = new AuthService(userRepo);
    const controller = new AuthController(authService);

    router.post("/login", controller.login);
    return router;
}
