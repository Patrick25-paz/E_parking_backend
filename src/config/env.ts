import "dotenv/config";
import { z } from "zod";

const booleanString = z
    .enum(["true", "false"])
    .default("false")
    .transform((v) => v === "true");

const envSchema = z.object({
    DATABASE_URL: z.string().min(1),
    PORT: z.coerce.number().int().positive().default(4000),
    JWT_SECRET: z.string().min(1),
    JWT_EXPIRES_IN: z.string().min(1).default("1d"),
    DATABASE_SSL: booleanString,
    DATABASE_SSL_REJECT_UNAUTHORIZED: booleanString,
    // MTN MoMo sandbox credentials
    MOMO_PRIMARY_KEY: z.string().min(1),
    MOMO_API_USER: z.string().uuid(),
    MOMO_API_KEY: z.string().min(1),
});

export const env = envSchema.parse(process.env);
