import { SubscriberRepository } from "../repositories/subscriberRepository";
import { TransactionRepository } from "../repositories/transactionRepository";
import { addMonths, diffInDaysCeil } from "../utils/date";
import { BadRequestError, NotFoundError } from "../utils/errors";

export class SubscriberService {
    constructor(private readonly subscriberRepo: SubscriberRepository, private readonly txRepo: TransactionRepository) { }

    async getSubscriptionStatus(userId: string, now: Date) {
        const profile = await this.subscriberRepo.findByUserId(userId);
        if (!profile) throw new NotFoundError("Subscriber profile not found");

        const active = profile.isActive && profile.subscriptionStart <= now && profile.subscriptionEnd >= now;
        const remainingDays = active ? Math.max(0, diffInDaysCeil(now, profile.subscriptionEnd)) : 0;
        const totalPaid = await this.txRepo.sumSuccessfulBySubscriberPhone(profile.user.phoneNumber);

        return {
            status: active ? "ACTIVE" : "EXPIRED",
            remainingDays,
            totalPaid,
            subscriptionStart: profile.subscriptionStart,
            subscriptionEnd: profile.subscriptionEnd,
            plateNumber: profile.plateNumber,
            isActiveFlag: profile.isActive,
        };
    }

    async renewSubscription(userId: string, months: number, now: Date) {
        if (months <= 0) throw new BadRequestError("months must be > 0");
        const profile = await this.subscriberRepo.findByUserId(userId);
        if (!profile) throw new NotFoundError("Subscriber profile not found");

        const base = profile.subscriptionEnd > now ? profile.subscriptionEnd : now;
        const newEnd = addMonths(base, months);
        const newStart = profile.subscriptionStart <= now ? profile.subscriptionStart : now;

        return this.subscriberRepo.updateSubscriptionByUserId(userId, newStart, newEnd, true);
    }
}
