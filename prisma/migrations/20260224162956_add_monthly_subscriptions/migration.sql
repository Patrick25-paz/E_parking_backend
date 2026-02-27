-- CreateEnum
CREATE TYPE "SubStatus" AS ENUM ('ACTIVE', 'EXPIRED');

-- CreateTable
CREATE TABLE "MonthlySubscription" (
    "id" UUID NOT NULL,
    "subscriberProfileId" UUID NOT NULL,
    "startDate" TIMESTAMP(3) NOT NULL,
    "endDate" TIMESTAMP(3) NOT NULL,
    "status" "SubStatus" NOT NULL,
    "transactionId" UUID,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "MonthlySubscription_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "MonthlySubscription_transactionId_key" ON "MonthlySubscription"("transactionId");

-- CreateIndex
CREATE INDEX "MonthlySubscription_subscriberProfileId_idx" ON "MonthlySubscription"("subscriberProfileId");

-- CreateIndex
CREATE INDEX "MonthlySubscription_endDate_idx" ON "MonthlySubscription"("endDate");

-- AddForeignKey
ALTER TABLE "MonthlySubscription" ADD CONSTRAINT "MonthlySubscription_subscriberProfileId_fkey" FOREIGN KEY ("subscriberProfileId") REFERENCES "SubscriberProfile"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MonthlySubscription" ADD CONSTRAINT "MonthlySubscription_transactionId_fkey" FOREIGN KEY ("transactionId") REFERENCES "Transaction"("id") ON DELETE SET NULL ON UPDATE CASCADE;
