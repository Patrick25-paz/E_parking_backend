import type { NextFunction, Request, Response } from "express";
import { AppError } from "../utils/errors";

export function errorHandler(err: unknown, _req: Request, res: Response, _next: NextFunction) {
    if (err instanceof AppError) {
        return res.status(err.statusCode).json({
            error: {
                code: err.code,
                message: err.message,
            },
        });
    }

    // Handle invalid JSON bodies from express.json()/body-parser.
    if (
        err &&
        typeof err === "object" &&
        "type" in err &&
        (err as { type?: unknown }).type === "entity.parse.failed" &&
        "statusCode" in err &&
        typeof (err as { statusCode?: unknown }).statusCode === "number"
    ) {
        return res.status(400).json({
            error: {
                code: "BAD_REQUEST",
                message: "Invalid JSON body",
            },
        });
    }

    // eslint-disable-next-line no-console
    console.error(err);
    return res.status(500).json({
        error: {
            code: "INTERNAL_SERVER_ERROR",
            message: "Something went wrong",
        },
    });
}
