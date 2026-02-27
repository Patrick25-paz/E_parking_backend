-- CreateEnum
CREATE TYPE "Role" AS ENUM ('MANAGER', 'GUARD', 'SUBSCRIBER');

-- CreateEnum
CREATE TYPE "PaymentStatus" AS ENUM ('PAID', 'UNPAID', 'SUBSCRIPTION');

-- CreateEnum
CREATE TYPE "TransactionStatus" AS ENUM ('SUCCESS', 'FAILED', 'PENDING');

-- CreateTable
CREATE TABLE "User" (
    "id" UUID NOT NULL,
    "name" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "password" TEXT NOT NULL,
    "role" "Role" NOT NULL,
    "phoneNumber" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "User_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SubscriberProfile" (
    "id" UUID NOT NULL,
    "userId" UUID NOT NULL,
    "plateNumber" TEXT NOT NULL,
    "subscriptionStart" TIMESTAMP(3) NOT NULL,
    "subscriptionEnd" TIMESTAMP(3) NOT NULL,
    "isActive" BOOLEAN NOT NULL DEFAULT true,

    CONSTRAINT "SubscriberProfile_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ParkingEvent" (
    "id" UUID NOT NULL,
    "plateNumber" TEXT NOT NULL,
    "phoneNumber" TEXT,
    "entryTime" TIMESTAMP(3) NOT NULL,
    "exitTime" TIMESTAMP(3),
    "paymentStatus" "PaymentStatus" NOT NULL,
    "amount" INTEGER NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ParkingEvent_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Transaction" (
    "id" UUID NOT NULL,
    "parkingEventId" UUID NOT NULL,
    "momoTransactionId" TEXT,
    "amount" INTEGER NOT NULL,
    "status" "TransactionStatus" NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Transaction_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "User_email_key" ON "User"("email");

-- CreateIndex
CREATE INDEX "User_role_idx" ON "User"("role");

-- CreateIndex
CREATE UNIQUE INDEX "SubscriberProfile_userId_key" ON "SubscriberProfile"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "SubscriberProfile_plateNumber_key" ON "SubscriberProfile"("plateNumber");

-- CreateIndex
CREATE INDEX "ParkingEvent_plateNumber_idx" ON "ParkingEvent"("plateNumber");

-- CreateIndex
CREATE INDEX "ParkingEvent_entryTime_idx" ON "ParkingEvent"("entryTime");

-- CreateIndex
CREATE INDEX "ParkingEvent_createdAt_idx" ON "ParkingEvent"("createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "Transaction_parkingEventId_key" ON "Transaction"("parkingEventId");

-- AddForeignKey
ALTER TABLE "SubscriberProfile" ADD CONSTRAINT "SubscriberProfile_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Transaction" ADD CONSTRAINT "Transaction_parkingEventId_fkey" FOREIGN KEY ("parkingEventId") REFERENCES "ParkingEvent"("id") ON DELETE CASCADE ON UPDATE CASCADE;
