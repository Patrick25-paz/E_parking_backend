import type { RequestHandler } from "express";
import { z } from "zod";
import { AuthService } from "../services/authService";

const loginSchema = z.object({
    email: z.string().email(),
    password: z.string().min(1),
});

export class AuthController {
    constructor(private readonly authService: AuthService) { }

    login: RequestHandler = async (req, res, next) => {
        try {
            const body = loginSchema.parse(req.body);
            const result = await this.authService.login(body.email, body.password);
            return res.json(result);
        } catch (err) {
            return next(err);
        }
    };
}
