import { NextResponse } from "next/server";
import { SubscriptionStatus } from "@/generated/prisma/client";
import { getPrisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

async function runExpirationJob(request: Request) {
  const cronSecret = process.env.CRON_SECRET;

  if (cronSecret) {
    const authorization = request.headers.get("authorization");

    if (authorization !== `Bearer ${cronSecret}`) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
  }

  const prisma = getPrisma();
  const today = new Date();
  const inSevenDays = new Date(today);
  inSevenDays.setDate(today.getDate() + 7);

  const expired = await prisma.subscription.updateMany({
    where: {
      status: { in: [SubscriptionStatus.ACTIVE, SubscriptionStatus.EXPIRES_SOON] },
      OR: [
        { expirationDate: { lt: today } },
        { remainingSessions: { lte: 0 } },
      ],
    },
    data: {
      status: SubscriptionStatus.EXPIRED,
      remainingSessions: 0,
    },
  });

  const expiringSoon = await prisma.subscription.updateMany({
    where: {
      status: SubscriptionStatus.ACTIVE,
      expirationDate: {
        gte: today,
        lte: inSevenDays,
      },
      remainingSessions: { gt: 0 },
    },
    data: {
      status: SubscriptionStatus.EXPIRES_SOON,
    },
  });

  return NextResponse.json({
    ok: true,
    expired: expired.count,
    expiringSoon: expiringSoon.count,
  });
}

export async function GET(request: Request) {
  return runExpirationJob(request);
}

export async function POST(request: Request) {
  return runExpirationJob(request);
}
