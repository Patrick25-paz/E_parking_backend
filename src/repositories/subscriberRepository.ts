import { prisma } from "../config/prisma";

export type CreateSubscriberInput = {
    user: {
        name: string;
        email: string;
        password: string;
        phoneNumber: string;
    };
    plateNumber: string;
    subscriptionStart: Date;
    subscriptionEnd: Date;
    isActive: boolean;
};

export class SubscriberRepository {
    async createMonthlySubscriber(input: CreateSubscriberInput) {
        return prisma.user.create({
            data: {
                name: input.user.name,
                email: input.user.email,
                password: input.user.password,
                role: "SUBSCRIBER",
                phoneNumber: input.user.phoneNumber,
                subscriber: {
                    create: {
                        plateNumber: input.plateNumber,
                        subscriptionStart: input.subscriptionStart,
                        subscriptionEnd: input.subscriptionEnd,
                        isActive: input.isActive,
                    },
                },
            },
            include: { subscriber: true },
        });
    }

    async updateSubscriptionByUserId(userId: string, subscriptionStart: Date, subscriptionEnd: Date, isActive: boolean) {
        return prisma.subscriberProfile.update({
            where: { userId },
            data: {
                subscriptionStart,
                subscriptionEnd,
                isActive,
            },
            include: { user: true },
        });
    }

    async findByPlateOrPhone(plateOrPhone: string) {
        return prisma.subscriberProfile.findFirst({
            where: {
                OR: [{ plateNumber: plateOrPhone }, { user: { phoneNumber: plateOrPhone } }],
            },
            include: { user: true },
        });
    }

    async findByUserId(userId: string) {
        return prisma.subscriberProfile.findUnique({ where: { userId }, include: { user: true } });
    }

    async findById(id: string) {
        return prisma.subscriberProfile.findUnique({ where: { id }, include: { user: true } });
    }

    async countAll() {
        return prisma.subscriberProfile.count();
    }

    async countActive(now: Date) {
        return prisma.subscriberProfile.count({
            where: {
                isActive: true,
                subscriptionStart: { lte: now },
                subscriptionEnd: { gte: now },
            },
        });
    }

    async listAllWithUser() {
        return prisma.subscriberProfile.findMany({
            include: { user: true },
            orderBy: [{ user: { name: "asc" } }],
        });
    }

    async listBySubscriptionPeriod(from: Date, to: Date) {
        return prisma.subscriberProfile.findMany({
            where: {
                // subscription overlaps the given window
                subscriptionStart: { lte: to },
                subscriptionEnd: { gte: from },
            },
            include: { user: true },
            orderBy: [{ subscriptionStart: "desc" }],
        });
    }
}
