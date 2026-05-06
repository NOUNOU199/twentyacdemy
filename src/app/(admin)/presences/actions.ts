"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import {
  AttendanceStatus,
  SubscriptionStatus,
} from "@/generated/prisma/client";
import { nextUtcDay, parseInputDate } from "@/lib/dates";
import { fullName } from "@/lib/format";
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
      student: { isActive: true },
      startDate: { lte: nextSessionDate },
      expirationDate: { gte: sessionDate },
    },
    include: { student: true },
  });

  if (subscriptions.length !== subscriptionIds.length) {
    throw new Error(
      "La liste de presence n'est plus a jour. Rechargez la page: un etudiant a peut-etre ete ajoute, retire ou expire pour cette classe/date.",
    );
  }

  await prisma.$transaction(async (tx) => {
    for (const subscription of subscriptions) {
      const attendanceStatus = parseAttendanceStatus(
        formData.get(`attendanceStatus_${subscription.id}`),
      );
      const notes = String(formData.get(`notes_${subscription.id}`) ?? "").trim() || null;
      const existingAttendance = await tx.sessionAttendance.findUnique({
        where: {
          subscriptionId_sessionDate: {
            subscriptionId: subscription.id,
            sessionDate,
          },
        },
      });

      const presentAttendancesWithoutThisSession = await tx.sessionAttendance.count({
        where: {
          subscriptionId: subscription.id,
          status: AttendanceStatus.PRESENT,
          id: existingAttendance ? { not: existingAttendance.id } : undefined,
        },
      });

      if (
        attendanceStatus === AttendanceStatus.PRESENT &&
        presentAttendancesWithoutThisSession >= subscription.totalSessions
      ) {
        throw new Error(
          `${fullName(subscription.student)} n'a plus de seances restantes. Marquez-le absent, renouvelez son abonnement, ou corrigez une ancienne presence.`,
        );
      }

      if (subscription.status === SubscriptionStatus.CANCELLED) {
        throw new Error(
          `${fullName(subscription.student)} a un abonnement annule. Rechargez la page avant de valider cette presence.`,
        );
      }

      if (existingAttendance) {
        await tx.sessionAttendance.update({
          where: { id: existingAttendance.id },
          data: { sessionDate, attendedAt: sessionDate, status: attendanceStatus, notes },
        });
      } else {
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
      }

      const presentAttendances = await tx.sessionAttendance.count({
        where: {
          subscriptionId: subscription.id,
          status: AttendanceStatus.PRESENT,
        },
      });
      const remainingSessions = Math.max(0, subscription.totalSessions - presentAttendances);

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
  redirect(`/presences?classId=${classId}&date=${sessionDateValue}&saved=1`);
}
