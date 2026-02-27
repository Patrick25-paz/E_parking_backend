import type { TransactionStatus } from "@prisma/client";
import { prisma } from "../config/prisma";

export type CreateTransactionInput = {
    parkingEventId: string;
    momoTransactionId?: string;
    amount: number;
    status: TransactionStatus;
};

export class TransactionRepository {
    async create(input: CreateTransactionInput) {
        return prisma.transaction.create({
            data: {
                parkingEventId: input.parkingEventId,
                momoTransactionId: input.momoTransactionId,
                amount: input.amount,
                status: input.status,
            },
        });
    }

    async findById(id: string) {
        return prisma.transaction.findUnique({ where: { id } });
    }

    async updateStatus(id: string, status: TransactionStatus, momoTransactionId?: string) {
        return prisma.transaction.update({
            where: { id },
            data: {
                status,
                ...(momoTransactionId !== undefined ? { momoTransactionId } : {}),
            },
        });
    }

    async sumSuccessfulBySubscriberPhone(phoneNumber: string) {
        // Uses ParkingEvent.phoneNumber as a loose link for manual system reporting.
        const agg = await prisma.transaction.aggregate({
            where: {
                status: "SUCCESS",
                parkingEvent: { phoneNumber },
            },
            _sum: { amount: true },
        });
        return agg._sum.amount ?? 0;
    }

    async listSuccessfulByDateRange(from: Date, to: Date) {
        return prisma.transaction.findMany({
            where: {
                status: "SUCCESS",
                createdAt: { gte: from, lte: to },
            },
            include: {
                parkingEvent: {
                    select: {
                        plateNumber: true,
                        phoneNumber: true,
                        entryTime: true,
                        paymentStatus: true,
                    },
                },
            },
            orderBy: { createdAt: "desc" },
        });
    }
}
