import { SubscriptionStatus } from "@/generated/prisma/client";
import { getPrisma } from "@/lib/prisma";

type PrismaClient = ReturnType<typeof getPrisma>;

export async function expireOverdueSubscriptions(prisma: PrismaClient, today = new Date()) {
  await prisma.subscription.updateMany({
    where: {
      status: { in: [SubscriptionStatus.ACTIVE, SubscriptionStatus.EXPIRES_SOON] },
      expirationDate: { lt: today },
    },
    data: {
      remainingSessions: 0,
      status: SubscriptionStatus.EXPIRED,
    },
  });
}
