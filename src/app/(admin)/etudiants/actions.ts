"use server";

import { addMonths } from "date-fns";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { AttendanceStatus, PaymentMethod } from "@/generated/prisma/client";
import { getPrisma } from "@/lib/prisma";
import { requireAdminSession } from "@/lib/session";
import { normalizeSchoolLevel } from "@/lib/school-levels";
import { getSubscriptionStatus } from "@/lib/status";

function parseSessionDate(value: string) {
  if (!value) {
    throw new Error("Date de seance obligatoire.");
  }

  return new Date(`${value}T00:00:00.000Z`);
}

export async function createStudentWithSubscription(formData: FormData) {
  await requireAdminSession();
  const prisma = getPrisma();
  const firstName = String(formData.get("firstName") ?? "").trim();
  const lastName = String(formData.get("lastName") ?? "").trim();
  const birthDate = new Date(String(formData.get("birthDate")));
  const schoolLevel = normalizeSchoolLevel(String(formData.get("schoolLevel") ?? ""));
  const parentName = String(formData.get("parentName") ?? "").trim();
  const parentPhone = String(formData.get("parentPhone") ?? "").trim();
  const parentEmail = String(formData.get("parentEmail") ?? "").trim() || null;
  const classId = String(formData.get("classId") ?? "");
  const startDate = new Date(String(formData.get("startDate")));
  const durationMonths = Number(formData.get("durationMonths") ?? 1);
  const totalSessions = Number(formData.get("totalSessions") ?? 12);
  const amountPaid = String(formData.get("amountPaid") ?? "0");
  const method = String(formData.get("method") ?? PaymentMethod.CASH) as PaymentMethod;
  const expirationDate = addMonths(startDate, durationMonths);
  const status = getSubscriptionStatus(expirationDate, totalSessions);

  if (!firstName || !lastName || !classId || !parentPhone || !schoolLevel) {
    throw new Error("Informations etudiant incompletes.");
  }

  const student = await prisma.$transaction(async (tx) => {
    const createdStudent = await tx.student.create({
      data: {
        firstName,
        lastName,
        birthDate,
        schoolLevel,
        parentName,
        parentPhone,
        parentEmail,
      },
    });

    const subscription = await tx.subscription.create({
      data: {
        studentId: createdStudent.id,
        classId,
        startDate,
        expirationDate,
        durationMonths,
        totalSessions,
        remainingSessions: totalSessions,
        amountPaid,
        status,
      },
    });

    await tx.studentPayment.create({
      data: {
        studentId: createdStudent.id,
        subscriptionId: subscription.id,
        amount: amountPaid,
        method,
        paidAt: startDate,
      },
    });

    await tx.receipt.create({
      data: {
        studentId: createdStudent.id,
        subscriptionId: subscription.id,
        amount: amountPaid,
        issuedAt: startDate,
        signedBy: "Administration",
      },
    });

    return createdStudent;
  });

  revalidatePath("/dashboard");
  revalidatePath("/etudiants");
  redirect(`/etudiants/${student.id}`);
}

export async function recordAttendance(formData: FormData) {
  await requireAdminSession();
  const prisma = getPrisma();
  const studentId = String(formData.get("studentId") ?? "");
  const subscriptionId = String(formData.get("subscriptionId") ?? "");
  const attendedAtValue = String(formData.get("attendedAt") ?? "");
  const sessionDate = parseSessionDate(attendedAtValue);
  const attendanceStatus = String(
    formData.get("attendanceStatus") ?? AttendanceStatus.PRESENT,
  ) as AttendanceStatus;
  const notes = String(formData.get("notes") ?? "").trim() || null;

  const subscription = await prisma.subscription.findUnique({
    where: { id: subscriptionId },
  });

  if (!subscription || subscription.remainingSessions <= 0) {
    throw new Error("Aucune seance restante.");
  }

  const nextSessionDate = new Date(sessionDate);
  nextSessionDate.setUTCDate(nextSessionDate.getUTCDate() + 1);

  const existingAttendance = await prisma.sessionAttendance.findFirst({
    where: {
      subscriptionId,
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
    throw new Error("Cette seance est deja enregistree pour cette date.");
  }

  const remainingSessions = subscription.remainingSessions - 1;
  const status = getSubscriptionStatus(subscription.expirationDate, remainingSessions);

  await prisma.$transaction([
    prisma.sessionAttendance.create({
      data: {
        studentId,
        subscriptionId,
        sessionDate,
        attendedAt: sessionDate,
        status: attendanceStatus,
        notes,
      },
    }),
    prisma.subscription.update({
      where: { id: subscriptionId },
      data: {
        remainingSessions,
        status,
      },
    }),
  ]);

  revalidatePath("/dashboard");
  revalidatePath("/etudiants");
  revalidatePath(`/etudiants/${studentId}`);
}

export async function renewSubscription(formData: FormData) {
  await requireAdminSession();
  const prisma = getPrisma();
  const studentId = String(formData.get("studentId") ?? "");
  const classId = String(formData.get("classId") ?? "");
  const startDate = new Date(String(formData.get("startDate")));
  const durationMonths = Number(formData.get("durationMonths") ?? 1);
  const totalSessions = Number(formData.get("totalSessions") ?? 12);
  const amountPaid = String(formData.get("amountPaid") ?? "0");
  const method = String(formData.get("method") ?? PaymentMethod.CASH) as PaymentMethod;
  const expirationDate = addMonths(startDate, durationMonths);

  const subscription = await prisma.subscription.create({
    data: {
      studentId,
      classId,
      startDate,
      expirationDate,
      durationMonths,
      totalSessions,
      remainingSessions: totalSessions,
      amountPaid,
      status: getSubscriptionStatus(expirationDate, totalSessions),
      payments: {
        create: {
          studentId,
          amount: amountPaid,
          method,
          paidAt: startDate,
        },
      },
    },
  });

  await prisma.receipt.create({
    data: {
      studentId,
      subscriptionId: subscription.id,
      amount: amountPaid,
      issuedAt: startDate,
      signedBy: "Administration",
    },
  });

  revalidatePath("/dashboard");
  revalidatePath("/etudiants");
  revalidatePath(`/etudiants/${studentId}`);
}
