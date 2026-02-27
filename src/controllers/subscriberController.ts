import type { RequestHandler } from "express";
import { z } from "zod";
import { SubscriberService } from "../services/subscriberService";
import { UnauthorizedError } from "../utils/errors";

const renewSchema = z.object({
    months: z.number().int().positive(),
});

export class SubscriberController {
    constructor(private readonly subscriberService: SubscriberService) { }

    getStatus: RequestHandler = async (req, res, next) => {
        try {
            if (!req.user) throw new UnauthorizedError();
            const result = await this.subscriberService.getSubscriptionStatus(req.user.id, new Date());
            return res.json(result);
        } catch (err) {
            return next(err);
        }
    };

    renew: RequestHandler = async (req, res, next) => {
        try {
            if (!req.user) throw new UnauthorizedError();
            const body = renewSchema.parse(req.body);
            const updated = await this.subscriberService.renewSubscription(req.user.id, body.months, new Date());
            return res.json(updated);
        } catch (err) {
            return next(err);
        }
    };
}
