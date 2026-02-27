import "dotenv/config";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
    const profiles = await prisma.subscriberProfile.findMany();
    const now = new Date();
    let seeded = 0;

    for (const p of profiles) {
        // Only seed if no record exists yet
        const existing = await prisma.monthlySubscription.findFirst({
            where: { subscriberProfileId: p.id },
        });
        if (existing) continue;

        const status = p.subscriptionEnd >= now ? "ACTIVE" : "EXPIRED";
        await prisma.monthlySubscription.create({
            data: {
                subscriberProfileId: p.id,
                startDate: p.subscriptionStart,
                endDate: p.subscriptionEnd,
                status,
            },
        });
        seeded++;
    }

    console.log(`Seeded ${seeded} MonthlySubscription records from ${profiles.length} SubscriberProfiles.`);
}

main()
    .catch((e) => { console.error(e); process.exit(1); })
    .finally(() => prisma.$disconnect());
