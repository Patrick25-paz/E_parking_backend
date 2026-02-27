import type { PaymentStatus } from "@prisma/client";
import { Prisma } from "@prisma/client";
import { prisma } from "../config/prisma";

export type CreateParkingEventInput = {
    plateNumber: string;
    phoneNumber?: string;
    entryTime: Date;
    exitTime?: Date;
    paymentStatus: PaymentStatus;
    amount: number;
};

export class ParkingEventRepository {
    async create(input: CreateParkingEventInput) {
        return prisma.parkingEvent.create({
            data: {
                plateNumber: input.plateNumber,
                phoneNumber: input.phoneNumber,
                entryTime: input.entryTime,
                exitTime: input.exitTime,
                paymentStatus: input.paymentStatus,
                amount: input.amount,
            },
        });
    }

    async setPaymentStatus(id: string, paymentStatus: PaymentStatus) {
        try {
            return await prisma.parkingEvent.update({ where: { id }, data: { paymentStatus } });
        } catch (err: unknown) {
            if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2025") {
                return null;
            }
            throw err;
        }
    }

    async getTodayCount(from: Date, to: Date) {
        return prisma.parkingEvent.count({ where: { createdAt: { gte: from, lte: to } } });
    }

    async getTodayRevenue(from: Date, to: Date) {
        const agg = await prisma.parkingEvent.aggregate({
            where: { createdAt: { gte: from, lte: to }, paymentStatus: { in: ["PAID"] } },
            _sum: { amount: true },
        });
        return agg._sum.amount ?? 0;
    }

    async countSubscriptionMismatches(from: Date, to: Date) {
        // A mismatch is a parking event marked as SUBSCRIPTION without an active subscription at entry time.
        const events = await prisma.parkingEvent.findMany({
            where: { createdAt: { gte: from, lte: to }, paymentStatus: "SUBSCRIPTION" },
            select: { plateNumber: true, entryTime: true },
        });

        let mismatches = 0;
        for (const e of events) {
            const active = await prisma.subscriberProfile.findFirst({
                where: {
                    plateNumber: e.plateNumber,
                    isActive: true,
                    subscriptionStart: { lte: e.entryTime },
                    subscriptionEnd: { gte: e.entryTime },
                },
                select: { id: true },
            });
            if (!active) mismatches += 1;
        }
        return mismatches;
    }

    async listByCreatedAtRange(from: Date, to: Date) {
        return prisma.parkingEvent.findMany({
            where: { createdAt: { gte: from, lte: to } },
            orderBy: [{ createdAt: "desc" }],
        });
    }
}
