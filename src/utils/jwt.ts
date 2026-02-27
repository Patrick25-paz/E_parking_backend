import jwt, { type Secret, type SignOptions } from "jsonwebtoken";
import type { Role } from "@prisma/client";
import { env } from "../config/env";

export type JwtUserPayload = {
    sub: string;
    role: Role;
    name: string;
    email: string;
};

export function signAccessToken(payload: JwtUserPayload): string {
    const secret: Secret = env.JWT_SECRET;
    const options: SignOptions = {
        expiresIn: env.JWT_EXPIRES_IN as SignOptions["expiresIn"],
    };
    return jwt.sign(payload, secret, options);
}

export function verifyAccessToken(token: string): JwtUserPayload {
    const decoded = jwt.verify(token, env.JWT_SECRET);
    if (typeof decoded !== "object" || decoded === null) {
        throw new Error("Invalid token");
    }

    const maybe = decoded as Partial<JwtUserPayload>;
    if (!maybe.sub || !maybe.role || !maybe.name || !maybe.email) {
        throw new Error("Invalid token payload");
    }

    return {
        sub: String(maybe.sub),
        role: maybe.role as Role,
        name: String(maybe.name),
        email: String(maybe.email),
    };
}
