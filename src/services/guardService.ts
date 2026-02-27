import type { PaymentStatus, TransactionStatus } from "@prisma/client";
import { SubscriberRepository } from "../repositories/subscriberRepository";
import { ParkingEventRepository } from "../repositories/parkingEventRepository";
import { TransactionRepository } from "../repositories/transactionRepository";
import { BadRequestError, NotFoundError } from "../utils/errors";
import { endOfToday, startOfToday } from "../utils/date";
import * as momoService from "./momoService";

export type GuardCheckResult =
    | { status: "SUBSCRIPTION_ACTIVE"; subscriber: { userId: string; name: string; phoneNumber: string; plateNumber: string } }
    | { status: "NOT_FOUND" }
    | { status: "SUBSCRIPTION_INACTIVE"; reason: "EXPIRED" | "DISABLED" };

export class GuardService {
    constructor(
        private readonly subscriberRepo: SubscriberRepository,
        private readonly parkingRepo: ParkingEventRepository,
        private readonly txRepo: TransactionRepository,
    ) { }

    async checkSubscriberByPlateOrPhone(plateOrPhone: string, now: Date): Promise<GuardCheckResult> {
        const profile = await this.subscriberRepo.findByPlateOrPhone(plateOrPhone);
        if (!profile) return { status: "NOT_FOUND" };

        if (!profile.isActive) return { status: "SUBSCRIPTION_INACTIVE", reason: "DISABLED" };
        if (profile.subscriptionStart > now || profile.subscriptionEnd < now) {
            return { status: "SUBSCRIPTION_INACTIVE", reason: "EXPIRED" };
        }

        return {
            status: "SUBSCRIPTION_ACTIVE",
            subscriber: {
                userId: profile.userId,
                name: profile.user.name,
                phoneNumber: profile.user.phoneNumber,
                plateNumber: profile.plateNumber,
            },
        };
    }

    async createParkingEventPayPerPark(input: { plateNumber: string; phoneNumber?: string; amount: number; now: Date }) {
        if (input.amount < 0) throw new BadRequestError("amount must be >= 0");

        return this.parkingRepo.create({
            plateNumber: input.plateNumber,
            phoneNumber: input.phoneNumber,
            entryTime: input.now,
            paymentStatus: "UNPAID",
            amount: input.amount,
        });
    }

    async recordPaymentMocked(input: {
        parkingEventId: string;
        momoTransactionId?: string;
        amount: number;
        now: Date;
    }) {
        if (input.amount < 0) throw new BadRequestError("amount must be >= 0");

        const event = await this.parkingRepo.setPaymentStatus(input.parkingEventId, "PAID" as PaymentStatus);
        if (!event) throw new NotFoundError("Parking event not found");

        const tx = await this.txRepo.create({
            parkingEventId: input.parkingEventId,
            momoTransactionId: input.momoTransactionId,
            amount: input.amount,
            status: "SUCCESS" as TransactionStatus,
        });

        return { event, transaction: tx };
    }

    // ─── MoMo Real Payment ─────────────────────────────────────────────────

    /**
     * Phase 1: Create a parking event + PENDING transaction, then push a
     * Request-to-Pay notification to the payer's phone via MoMo.
     */
    async initiatePayment(input: {
        plateNumber: string;
        phoneNumber: string;
        amount: number;
        now: Date;
    }) {
        if (input.amount <= 0) throw new BadRequestError("amount must be > 0");

        // 1. Create parking event (UNPAID)
        const parkingEvent = await this.parkingRepo.create({
            plateNumber: input.plateNumber,
            phoneNumber: input.phoneNumber,
            entryTime: input.now,
            paymentStatus: "UNPAID",
            amount: input.amount,
        });

        // 2. Send MoMo Request-to-Pay → get referenceId
        const referenceId = await momoService.requestToPay({
            phoneNumber: input.phoneNumber,
            amount: input.amount,
            payerMessage: `Parking fee for ${input.plateNumber}`,
            payeeNote: "E-Parking",
        });

        // 3. Create transaction as PENDING
        const transaction = await this.txRepo.create({
            parkingEventId: parkingEvent.id,
            momoTransactionId: referenceId,
            amount: input.amount,
            status: "PENDING",
        });

        return {
            parkingEventId: parkingEvent.id,
            transactionId: transaction.id,
            referenceId,
            status: "PENDING" as const,
        };
    }

    /**
     * Phase 2: Poll MoMo for the payment result and update records accordingly.
     */
    async confirmPayment(transactionId: string) {
        const transaction = await this.txRepo.findById(transactionId);
        if (!transaction) throw new NotFoundError("Transaction not found");

        if (!transaction.momoTransactionId) {
            throw new BadRequestError("Transaction has no MoMo reference ID");
        }

        if (transaction.status === "SUCCESS") {
            return { status: "SUCCESS" as const };
        }
        if (transaction.status === "FAILED") {
            return { status: "FAILED" as const };
        }

        // Poll MoMo
        const momoStatus = await momoService.getPaymentStatus(transaction.momoTransactionId);

        if (momoStatus === "SUCCESSFUL") {
            await this.txRepo.updateStatus(transaction.id, "SUCCESS");
            await this.parkingRepo.setPaymentStatus(transaction.parkingEventId, "PAID");
            return { status: "SUCCESS" as const };
        }

        if (momoStatus === "FAILED") {
            await this.txRepo.updateStatus(transaction.id, "FAILED");
            return { status: "FAILED" as const };
        }

        // Still PENDING
        return { status: "PENDING" as const };
    }

    async getTodayStats(now: Date) {
        const from = startOfToday(now);
        const to = endOfToday(now);
        const todayCount = await this.parkingRepo.getTodayCount(from, to);
        const todayRevenue = await this.parkingRepo.getTodayRevenue(from, to);
        return { todayCount, todayRevenue };
    }
}
