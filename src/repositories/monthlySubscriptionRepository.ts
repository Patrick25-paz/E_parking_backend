import type { SubStatus } from "@prisma/client";
import { prisma } from "../config/prisma";

export type CreateMonthlySubscriptionInput = {
    subscriberProfileId: string;
    startDate: Date;
    endDate: Date;
    transactionId?: string;
};

export class MonthlySubscriptionRepository {
    private computeStatus(endDate: Date, now: Date): SubStatus {
        return endDate >= now ? "ACTIVE" : "EXPIRED";
    }

    async create(input: CreateMonthlySubscriptionInput) {
        const now = new Date();
        const status = this.computeStatus(input.endDate, now);
        return prisma.monthlySubscription.create({
            data: {
                subscriberProfileId: input.subscriberProfileId,
                startDate: input.startDate,
                endDate: input.endDate,
                status,
                transactionId: input.transactionId,
            },
        });
    }

    async findLatestByProfileId(subscriberProfileId: string) {
        return prisma.monthlySubscription.findFirst({
            where: { subscriberProfileId },
            orderBy: { endDate: "desc" },
        });
    }

    /**
     * Batch-fetch the latest MonthlySubscription for each profile ID.
     * Uses a single query and picks the record with the latest endDate per profile.
     */
    async findLatestForProfileIds(profileIds: string[]): Promise<Map<string, { status: SubStatus; startDate: Date; endDate: Date }>> {
        if (profileIds.length === 0) return new Map();

        const records = await prisma.monthlySubscription.findMany({
            where: { subscriberProfileId: { in: profileIds } },
            orderBy: { endDate: "desc" },
        });

        // Keep only the latest record per profile
        const map = new Map<string, { status: SubStatus; startDate: Date; endDate: Date }>();
        for (const r of records) {
            if (!map.has(r.subscriberProfileId)) {
                map.set(r.subscriberProfileId, {
                    status: r.status,
                    startDate: r.startDate,
                    endDate: r.endDate,
                });
            }
        }
        return map;
    }

    async refreshStatuses() {
        const now = new Date();
        await prisma.monthlySubscription.updateMany({
            where: { status: "ACTIVE", endDate: { lt: now } },
            data: { status: "EXPIRED" },
        });
    }
}
