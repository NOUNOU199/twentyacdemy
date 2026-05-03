"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import {
  AttendanceStatus,
  SubscriptionStatus,
} from "@/generated/prisma/client";
import { nextUtcDay, parseInputDate } from "@/lib/dates";
import { getPrisma } from "@/lib/prisma";
import { requireAdminSession } from "@/lib/session";
import { getSubscriptionStatus } from "@/lib/status";

function parseAttendanceStatus(value: FormDataEntryValue | null) {
  if (value === AttendanceStatus.ABSENT) return AttendanceStatus.ABSENT;
  return AttendanceStatus.PRESENT;
}

export async function saveClassAttendance(formData: FormData) {
  await requireAdminSession();

  const prisma = getPrisma();
  const classId = String(formData.get("classId") ?? "");
  const sessionDateValue = String(formData.get("sessionDate") ?? "");
  const sessionDate = parseInputDate(sessionDateValue);
  const nextSessionDate = nextUtcDay(sessionDate);
  const subscriptionIds = formData.getAll("subscriptionId").map(String).filter(Boolean);

  if (!classId || subscriptionIds.length === 0) {
    throw new Error("Classe ou liste d'etudiants invalide.");
  }

  const subscriptions = await prisma.subscription.findMany({
    where: {
      id: { in: subscriptionIds },
      classId,
      startDate: { lte: nextSessionDate },
      expirationDate: { gte: sessionDate },
    },
  });

  await prisma.$transaction(async (tx) => {
    for (const subscription of subscriptions) {
      const attendanceStatus = parseAttendanceStatus(
        formData.get(`attendanceStatus_${subscription.id}`),
      );
      const notes = String(formData.get(`notes_${subscription.id}`) ?? "").trim() || null;

      const existingAttendance = await tx.sessionAttendance.findFirst({
        where: {
          subscriptionId: subscription.id,
          OR: [
            { sessionDate },
            {
              attendedAt: {
                gte: sessionDate,
                lt: nextSessionDate,
              },
            },
          ],
        },
      });

      if (existingAttendance) {
        await tx.sessionAttendance.update({
          where: { id: existingAttendance.id },
          data: {
            sessionDate,
            attendedAt: sessionDate,
            status: attendanceStatus,
            notes,
          },
        });
        continue;
      }

      if (
        subscription.remainingSessions <= 0 ||
        subscription.status === SubscriptionStatus.CANCELLED
      ) {
        continue;
      }

      const remainingSessions = subscription.remainingSessions - 1;

      await tx.sessionAttendance.create({
        data: {
          studentId: subscription.studentId,
          subscriptionId: subscription.id,
          sessionDate,
          attendedAt: sessionDate,
          status: attendanceStatus,
          notes,
        },
      });

      await tx.subscription.update({
        where: { id: subscription.id },
        data: {
          remainingSessions,
          status: getSubscriptionStatus(subscription.expirationDate, remainingSessions),
        },
      });
    }
  });

  revalidatePath("/presences");
  revalidatePath("/dashboard");
  revalidatePath("/etudiants");
  for (const subscription of subscriptions) {
    revalidatePath(`/etudiants/${subscription.studentId}`);
  }
  redirect(`/presences?classId=${classId}&date=${sessionDateValue}&saved=1`);
}
