import type { RequestHandler } from "express";
import { z } from "zod";
import { ManagerService } from "../services/managerService";

const createSubscriberSchema = z.object({
    name: z.string().min(1),
    email: z.string().email(),
    phoneNumber: z.string().min(1),
    plateNumber: z.string().min(1),
    subscriptionStart: z.string().datetime(),
    subscriptionEnd: z.string().datetime(),
    password: z.string().min(6),
});

const updateSubscriptionSchema = z.object({
    subscriptionStart: z.string().datetime(),
    subscriptionEnd: z.string().datetime(),
    isActive: z.boolean(),
});

export class ManagerController {
    constructor(private readonly managerService: ManagerService) { }

    createMonthlySubscriber: RequestHandler = async (req, res, next) => {
        try {
            const body = createSubscriberSchema.parse(req.body);
            const created = await this.managerService.createMonthlySubscriber({
                ...body,
                subscriptionStart: new Date(body.subscriptionStart),
                subscriptionEnd: new Date(body.subscriptionEnd),
            });
            return res.status(201).json(created);
        } catch (err) {
            return next(err);
        }
    };

    updateSubscription: RequestHandler = async (req, res, next) => {
        try {
            const userId = z.string().uuid().parse(req.params.userId);
            const body = updateSubscriptionSchema.parse(req.body);
            const updated = await this.managerService.updateSubscription(
                userId,
                new Date(body.subscriptionStart),
                new Date(body.subscriptionEnd),
                body.isActive,
            );
            return res.json(updated);
        } catch (err) {
            return next(err);
        }
    };

    getDashboardSummary: RequestHandler = async (_req, res, next) => {
        try {
            const summary = await this.managerService.getDashboardSummary(new Date());
            return res.json(summary);
        } catch (err) {
            return next(err);
        }
    };

    listSubscribers: RequestHandler = async (_req, res, next) => {
        try {
            const subscribers = await this.managerService.listSubscribers(new Date());
            return res.json(subscribers);
        } catch (err) {
            return next(err);
        }
    };

    getTodayReport: RequestHandler = async (_req, res, next) => {
        try {
            const report = await this.managerService.getTodayReport(new Date());
            return res.json(report);
        } catch (err) {
            return next(err);
        }
    };

    getSubscriptionsReport: RequestHandler = async (req, res, next) => {
        try {
            const currentYear = new Date().getFullYear();
            const year = req.query.year ? parseInt(String(req.query.year), 10) : currentYear;
            const month = req.query.month ? parseInt(String(req.query.month), 10) : null;

            if (isNaN(year) || year < 2026) {
                return res.status(400).json({ message: "Invalid year" });
            }
            if (month !== null && (isNaN(month) || month < 1 || month > 12)) {
                return res.status(400).json({ message: "Invalid month" });
            }

            const data = await this.managerService.getSubscriptionsReport(year, month);
            return res.json(data);
        } catch (err) {
            return next(err);
        }
    };
    getCompletedPaymentsReport: RequestHandler = async (req, res, next) => {
        try {
            const currentYear = new Date().getFullYear();
            const year = req.query.year ? parseInt(String(req.query.year), 10) : currentYear;
            const month = req.query.month ? parseInt(String(req.query.month), 10) : null;

            if (isNaN(year) || year < 2026) {
                return res.status(400).json({ message: "Invalid year" });
            }
            if (month !== null && (isNaN(month) || month < 1 || month > 12)) {
                return res.status(400).json({ message: "Invalid month" });
            }

            const data = await this.managerService.getCompletedPaymentsReport(year, month);
            return res.json(data);
        } catch (err) {
            return next(err);
        }
    };

    confirmRenewal: RequestHandler = async (req, res, next) => {
        try {
            const schema = z.object({
                transactionId: z.string().uuid(),
                subscriberProfileId: z.string().uuid(),
                startDate: z.string().datetime(),
                endDate: z.string().datetime(),
            });
            const body = schema.parse(req.body);
            const result = await this.managerService.confirmRenewal({
                transactionId: body.transactionId,
                subscriberProfileId: body.subscriberProfileId,
                startDate: new Date(body.startDate),
                endDate: new Date(body.endDate),
            });
            return res.json(result);
        } catch (err) {
            return next(err);
        }
    };
}
