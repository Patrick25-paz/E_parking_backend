INSERT INTO "MonthlySubscription" ("id", "subscriberProfileId", "startDate", "endDate", "status", "createdAt")
SELECT
  gen_random_uuid(),
  sp.id,
  sp."subscriptionStart",
  sp."subscriptionEnd",
  CASE
    WHEN sp."subscriptionEnd" >= NOW() THEN 'ACTIVE'::"SubStatus"
    ELSE 'EXPIRED'::"SubStatus"
  END,
  NOW()
FROM "SubscriberProfile" sp
WHERE sp.id NOT IN (
  SELECT "subscriberProfileId" FROM "MonthlySubscription"
);
