import type { RequestHandler } from "express";
import { UnauthorizedError } from "../utils/errors";
import { verifyAccessToken } from "../utils/jwt";

export const authenticate: RequestHandler = (req, _res, next) => {
    const authHeader = req.header("authorization");
    if (!authHeader) {
        return next(new UnauthorizedError("Missing Authorization header"));
    }

    const [scheme, token] = authHeader.split(" ");
    if (scheme !== "Bearer" || !token) {
        return next(new UnauthorizedError("Invalid Authorization header"));
    }

    try {
        const payload = verifyAccessToken(token);
        req.user = {
            id: payload.sub,
            role: payload.role,
            name: payload.name,
            email: payload.email,
        };
        return next();
    } catch {
        return next(new UnauthorizedError("Invalid or expired token"));
    }
};
