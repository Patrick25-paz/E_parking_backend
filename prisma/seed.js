"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const client_1 = require("@prisma/client");
const password_1 = require("../src/utils/password");
const prisma = new client_1.PrismaClient();
function daysFromNow(days) {
    const d = new Date();
    d.setDate(d.getDate() + days);
    return d;
}
async function main() {
    const managerPassword = await (0, password_1.hashPassword)("Manager@123");
    const guardPassword = await (0, password_1.hashPassword)("Guard@123");
    const subscriberPassword = await (0, password_1.hashPassword)("Subscriber@123");
    await prisma.transaction.deleteMany();
    await prisma.parkingEvent.deleteMany();
    await prisma.subscriberProfile.deleteMany();
    await prisma.user.deleteMany();
    const manager = await prisma.user.create({
        data: {
            name: "Main Manager",
            email: "manager@eparking.test",
            password: managerPassword,
            role: "MANAGER",
            phoneNumber: "+233000000001",
        },
    });
    const guard = await prisma.user.create({
        data: {
            name: "Front Gate Guard",
            email: "guard@eparking.test",
            password: guardPassword,
            role: "GUARD",
            phoneNumber: "+233000000002",
        },
    });
    const activeSubscriber = await prisma.user.create({
        data: {
            name: "Active Subscriber",
            email: "subscriber.active@eparking.test",
            password: subscriberPassword,
            role: "SUBSCRIBER",
            phoneNumber: "+233000000003",
            subscriber: {
                create: {
                    plateNumber: "GT-1234-24",
                    subscriptionStart: daysFromNow(-10),
                    subscriptionEnd: daysFromNow(20),
                    isActive: true,
                },
            },
        },
        include: { subscriber: true },
    });
    const expiredSubscriber = await prisma.user.create({
        data: {
            name: "Expired Subscriber",
            email: "subscriber.expired@eparking.test",
            password: subscriberPassword,
            role: "SUBSCRIBER",
            phoneNumber: "+233000000004",
            subscriber: {
                create: {
                    plateNumber: "GT-5678-24",
                    subscriptionStart: daysFromNow(-40),
                    subscriptionEnd: daysFromNow(-5),
                    isActive: true,
                },
            },
        },
        include: { subscriber: true },
    });
    // Today paid event
    const paidEvent = await prisma.parkingEvent.create({
        data: {
            plateNumber: "AS-1111-23",
            phoneNumber: "+233000000999",
            entryTime: new Date(),
            paymentStatus: "PAID",
            amount: 10,
        },
    });
    await prisma.transaction.create({
        data: {
            parkingEventId: paidEvent.id,
            momoTransactionId: "MOCK-TX-001",
            amount: 10,
            status: "SUCCESS",
        },
    });
    // Today subscription event (valid)
    await prisma.parkingEvent.create({
        data: {
            plateNumber: activeSubscriber.subscriber.plateNumber,
            phoneNumber: activeSubscriber.phoneNumber,
            entryTime: new Date(),
            paymentStatus: "SUBSCRIPTION",
            amount: 0,
        },
    });
    // Today subscription event (mismatch)
    await prisma.parkingEvent.create({
        data: {
            plateNumber: expiredSubscriber.subscriber.plateNumber,
            phoneNumber: expiredSubscriber.phoneNumber,
            entryTime: new Date(),
            paymentStatus: "SUBSCRIPTION",
            amount: 0,
        },
    });
    console.log("Seeded:", {
        manager: manager.email,
        guard: guard.email,
        activeSubscriber: activeSubscriber.email,
        expiredSubscriber: expiredSubscriber.email,
    });
}
main()
    .catch((e) => {
    console.error(e);
    process.exitCode = 1;
})
    .finally(async () => {
    await prisma.$disconnect();
});
