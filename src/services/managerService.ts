import type { Role } from "@prisma/client";
import { SubscriberRepository } from "../repositories/subscriberRepository";
import { ParkingEventRepository } from "../repositories/parkingEventRepository";
import { TransactionRepository } from "../repositories/transactionRepository";
import { MonthlySubscriptionRepository } from "../repositories/monthlySubscriptionRepository";
import { UserRepository } from "../repositories/userRepository";
import { BadRequestError, NotFoundError } from "../utils/errors";
import { hashPassword } from "../utils/password";
import { endOfToday, startOfToday } from "../utils/date";
import { GuardService } from "./guardService";
import { SubscriberRepository as SubscriberRepo2 } from "../repositories/subscriberRepository";

export class ManagerService {
    private readonly guardService: GuardService;

    constructor(
        private readonly userRepo: UserRepository,
        private readonly subscriberRepo: SubscriberRepository,
        private readonly parkingRepo: ParkingEventRepository,
        private readonly txRepo: TransactionRepository = new TransactionRepository(),
        private readonly monthlySubRepo: MonthlySubscriptionRepository = new MonthlySubscriptionRepository(),
    ) {
        const parkingRepo2 = new ParkingEventRepository();
        const txRepo2 = new TransactionRepository();
        const subRepo2 = new SubscriberRepo2();
        this.guardService = new GuardService(subRepo2, parkingRepo2, txRepo2);
    }

    async createMonthlySubscriber(input: {
        name: string;
        email: string;
        phoneNumber: string;
        plateNumber: string;
        subscriptionStart: Date;
        subscriptionEnd: Date;
        password: string;
    }) {
        const existing = await this.userRepo.findByEmail(input.email);
        if (existing) throw new BadRequestError("Email already exists");

        if (input.subscriptionEnd <= input.subscriptionStart) {
            throw new BadRequestError("subscriptionEnd must be after subscriptionStart");
        }

        const hashed = await hashPassword(input.password);
        const user = await this.subscriberRepo.createMonthlySubscriber({
            user: {
                name: input.name,
                email: input.email,
                password: hashed,
                phoneNumber: input.phoneNumber,
            },
            plateNumber: input.plateNumber,
            subscriptionStart: input.subscriptionStart,
            subscriptionEnd: input.subscriptionEnd,
            isActive: true,
        });

        // Seed initial MonthlySubscription record for the new subscriber
        const profile = user.subscriber;
        if (profile) {
            const now = new Date();
            await this.monthlySubRepo.create({
                subscriberProfileId: profile.id,
                startDate: input.subscriptionStart,
                endDate: input.subscriptionEnd,
            });
        }

        return {
            id: user.id,
            role: user.role as Role,
            name: user.name,
            email: user.email,
            phoneNumber: user.phoneNumber,
            subscriberProfile: user.subscriber,
        };
    }

    async updateSubscription(userId: string, subscriptionStart: Date, subscriptionEnd: Date, isActive: boolean) {
        const existing = await this.subscriberRepo.findByUserId(userId);
        if (!existing) throw new NotFoundError("Subscriber not found");
        if (subscriptionEnd <= subscriptionStart) {
            throw new BadRequestError("subscriptionEnd must be after subscriptionStart");
        }
        return this.subscriberRepo.updateSubscriptionByUserId(userId, subscriptionStart, subscriptionEnd, isActive);
    }

    async getDashboardSummary(now: Date) {
        const totalSubscribers = await this.subscriberRepo.countAll();
        const activeSubscribers = await this.subscriberRepo.countActive(now);

        const from = startOfToday(now);
        const to = endOfToday(now);
        const todayParkingCount = await this.parkingRepo.getTodayCount(from, to);
        const todayRevenue = await this.parkingRepo.getTodayRevenue(from, to);
        const mismatchCount = await this.parkingRepo.countSubscriptionMismatches(from, to);

        return {
            totalSubscribers,
            activeSubscribers,
            todayParkingCount,
            todayRevenue,
            alerts: {
                mismatchCount,
            },
        };
    }

    // ── Subscribers list — status from MonthlySubscription ────────────────

    async listSubscribers(now: Date) {
        const profiles = await this.subscriberRepo.listAllWithUser();
        const profileIds = profiles.map((p) => p.id);
        const latestSubMap = await this.monthlySubRepo.findLatestForProfileIds(profileIds);

        return profiles.map((p) => {
            const latest = latestSubMap.get(p.id);
            let status: "ACTIVE" | "EXPIRED" | "INACTIVE";
            let subscriptionStart: Date = p.subscriptionStart;
            let subscriptionEnd: Date = p.subscriptionEnd;

            if (!p.isActive) {
                status = "INACTIVE";
            } else if (!latest) {
                // No MonthlySubscription record yet — fall back to profile dates
                status = now > p.subscriptionEnd ? "EXPIRED" : "ACTIVE";
            } else {
                subscriptionStart = latest.startDate;
                subscriptionEnd = latest.endDate;
                status = latest.status === "ACTIVE" && now <= latest.endDate ? "ACTIVE" : "EXPIRED";
            }

            return {
                userId: p.userId,
                subscriberProfileId: p.id,
                name: p.user.name,
                email: p.user.email,
                phoneNumber: p.user.phoneNumber,
                plateNumber: p.plateNumber,
                subscriptionStart,
                subscriptionEnd,
                isActive: p.isActive,
                status,
            };
        });
    }

    async getTodayReport(now: Date) {
        const from = startOfToday(now);
        const to = endOfToday(now);

        const todayParkingCount = await this.parkingRepo.getTodayCount(from, to);
        const todayRevenue = await this.parkingRepo.getTodayRevenue(from, to);
        const mismatchCount = await this.parkingRepo.countSubscriptionMismatches(from, to);
        const events = await this.parkingRepo.listByCreatedAtRange(from, to);

        return {
            from,
            to,
            summary: {
                todayParkingCount,
                todayRevenue,
                mismatchCount,
            },
            events,
        };
    }

    async getSubscriptionsReport(year: number, month: number | null) {
        let from: Date;
        let to: Date;

        if (month !== null) {
            from = new Date(year, month - 1, 1, 0, 0, 0, 0);
            to = new Date(year, month, 0, 23, 59, 59, 999);
        } else {
            from = new Date(year, 0, 1, 0, 0, 0, 0);
            to = new Date(year, 11, 31, 23, 59, 59, 999);
        }

        const now = new Date();
        const profiles = await this.subscriberRepo.listBySubscriptionPeriod(from, to);

        return profiles.map((p) => {
            let status: "ACTIVE" | "EXPIRED" | "INACTIVE" = "INACTIVE";
            if (!p.isActive) {
                status = "INACTIVE";
            } else if (now > p.subscriptionEnd) {
                status = "EXPIRED";
            } else if (now >= p.subscriptionStart && now <= p.subscriptionEnd) {
                status = "ACTIVE";
            }

            return {
                userId: p.userId,
                name: p.user.name,
                email: p.user.email,
                phoneNumber: p.user.phoneNumber,
                plateNumber: p.plateNumber,
                subscriptionStart: p.subscriptionStart,
                subscriptionEnd: p.subscriptionEnd,
                isActive: p.isActive,
                status,
            };
        });
    }

    // ── Renewal via MoMo ─────────────────────────────────────────────────

    /**
     * Confirms a pending MoMo renewal payment and, on SUCCESS,
     * creates a new MonthlySubscription record and updates SubscriberProfile dates.
     */
    async confirmRenewal(input: {
        transactionId: string;
        subscriberProfileId: string;
        startDate: Date;
        endDate: Date;
    }) {
        if (input.endDate <= input.startDate) {
            throw new BadRequestError("endDate must be after startDate");
        }

        const result = await this.guardService.confirmPayment(input.transactionId);

        if (result.status === "SUCCESS") {
            // Create new MonthlySubscription record
            const sub = await this.monthlySubRepo.create({
                subscriberProfileId: input.subscriberProfileId,
                startDate: input.startDate,
                endDate: input.endDate,
                transactionId: input.transactionId,
            });

            // Also update SubscriberProfile dates so the legacy fields stay in sync
            await this.subscriberRepo.updateSubscriptionByUserId(
                // subscriberProfileId is the profile id, we need userId
                // We'll look up the profile to get userId
                (await this.subscriberRepo.findById(input.subscriberProfileId))?.userId ?? "",
                input.startDate,
                input.endDate,
                true,
            );

            return { status: "SUCCESS" as const, subscriptionId: sub.id };
        }

        return { status: result.status };
    }

    async getCompletedPaymentsReport(year: number, month: number | null) {
        let from: Date;
        let to: Date;

        if (month !== null) {
            from = new Date(year, month - 1, 1, 0, 0, 0, 0);
            to = new Date(year, month, 0, 23, 59, 59, 999);
        } else {
            from = new Date(year, 0, 1, 0, 0, 0, 0);
            to = new Date(year, 11, 31, 23, 59, 59, 999);
        }

        const [transactions, allSubscribers] = await Promise.all([
            this.txRepo.listSuccessfulByDateRange(from, to),
            this.subscriberRepo.listAllWithUser(),
        ]);

        const plateToName = new Map<string, string>();
        for (const s of allSubscribers) {
            plateToName.set(s.plateNumber, s.user.name);
        }

        const totalAmount = transactions.reduce((sum, t) => sum + t.amount, 0);

        const items = transactions.map((t) => ({
            transactionId: t.id,
            customerName: plateToName.get(t.parkingEvent.plateNumber) ?? null,
            amount: t.amount,
            paidAt: t.createdAt,
            plateNumber: t.parkingEvent.plateNumber,
            phoneNumber: t.parkingEvent.phoneNumber ?? null,
            entryTime: t.parkingEvent.entryTime,
        }));

        return {
            from,
            to,
            summary: {
                totalTransactions: items.length,
                totalAmount,
            },
            items,
        };
    }
}
