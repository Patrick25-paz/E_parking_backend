import type { RequestHandler } from "express";
import { z } from "zod";
import { GuardService } from "../services/guardService";

const checkSchema = z.object({
    query: z.string().min(1),
});

const createEventSchema = z.object({
    plateNumber: z.string().min(1),
    phoneNumber: z.string().min(1).optional(),
    amount: z.number().int().nonnegative(),
});

const recordPaymentSchema = z.object({
    parkingEventId: z.string().uuid(),
    momoTransactionId: z.string().min(1).optional(),
    amount: z.number().int().nonnegative(),
});

const initiatePaymentSchema = z.object({
    plateNumber: z.string().min(1),
    /** Phone number in international format without '+', e.g. 250700000000 */
    phoneNumber: z.string().min(9).max(15),
    /** Amount in RWF */
    amount: z.number().int().positive(),
});

const confirmPaymentSchema = z.object({
    transactionId: z.string().uuid(),
});

export class GuardController {
    constructor(private readonly guardService: GuardService) { }

    check: RequestHandler = async (req, res, next) => {
        try {
            const body = checkSchema.parse(req.body);
            const result = await this.guardService.checkSubscriberByPlateOrPhone(body.query, new Date());
            return res.json(result);
        } catch (err) {
            return next(err);
        }
    };

    createParkingEvent: RequestHandler = async (req, res, next) => {
        try {
            const body = createEventSchema.parse(req.body);
            const event = await this.guardService.createParkingEventPayPerPark({
                plateNumber: body.plateNumber,
                phoneNumber: body.phoneNumber,
                amount: body.amount,
                now: new Date(),
            });
            return res.status(201).json(event);
        } catch (err) {
            return next(err);
        }
    };

    recordPayment: RequestHandler = async (req, res, next) => {
        try {
            const body = recordPaymentSchema.parse(req.body);
            const result = await this.guardService.recordPaymentMocked({
                parkingEventId: body.parkingEventId,
                momoTransactionId: body.momoTransactionId,
                amount: body.amount,
                now: new Date(),
            });
            return res.json(result);
        } catch (err) {
            return next(err);
        }
    };

    /** POST /guard/momo/initiate — sends MoMo push and stores PENDING transaction */
    initiateMomoPayment: RequestHandler = async (req, res, next) => {
        try {
            const body = initiatePaymentSchema.parse(req.body);
            const result = await this.guardService.initiatePayment({
                plateNumber: body.plateNumber,
                phoneNumber: body.phoneNumber,
                amount: body.amount,
                now: new Date(),
            });
            return res.status(201).json(result);
        } catch (err) {
            return next(err);
        }
    };

    /** POST /guard/momo/confirm — polls MoMo and finalises transaction */
    confirmMomoPayment: RequestHandler = async (req, res, next) => {
        try {
            const body = confirmPaymentSchema.parse(req.body);
            const result = await this.guardService.confirmPayment(body.transactionId);
            return res.json(result);
        } catch (err) {
            return next(err);
        }
    };

    todayCount: RequestHandler = async (_req, res, next) => {
        try {
            const stats = await this.guardService.getTodayStats(new Date());
            return res.json({ todayCount: stats.todayCount });
        } catch (err) {
            return next(err);
        }
    };

    todayRevenue: RequestHandler = async (_req, res, next) => {
        try {
            const stats = await this.guardService.getTodayStats(new Date());
            return res.json({ todayRevenue: stats.todayRevenue });
        } catch (err) {
            return next(err);
        }
    };
}
