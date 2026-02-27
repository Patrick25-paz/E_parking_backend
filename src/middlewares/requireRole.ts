import type { RequestHandler } from "express";
import type { Role } from "@prisma/client";
import { ForbiddenError, UnauthorizedError } from "../utils/errors";

export function requireRole(allowedRoles: readonly Role[]): RequestHandler {
    return (req, _res, next) => {
        if (!req.user) {
            return next(new UnauthorizedError());
        }
        if (!allowedRoles.includes(req.user.role)) {
            return next(new ForbiddenError());
        }
        return next();
    };
}
