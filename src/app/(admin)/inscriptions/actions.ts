"use server";

import { addMonths } from "date-fns";
import { revalidatePath } from "next/cache";
import { PaymentMethod } from "@/generated/prisma/client";
import { getPrisma } from "@/lib/prisma";
import { requireAdminSession } from "@/lib/session";
import { getSubscriptionStatus } from "@/lib/status";

export async function validateOnlineRegistration(formData: FormData) {
  await requireAdminSession();
  const prisma = getPrisma();
  const registrationId = String(formData.get("registrationId") ?? "");
  const classId = String(formData.get("classId") ?? "");
  const amountPaid = String(formData.get("amountPaid") ?? "0");
  const totalSessions = Number(formData.get("totalSessions") ?? 12);
  const durationMonths = Number(formData.get("durationMonths") ?? 1);
  const startDate = new Date(String(formData.get("startDate")));
  const expirationDate = addMonths(startDate, durationMonths);
  const method = String(formData.get("method") ?? PaymentMethod.CASH) as PaymentMethod;

  const registration = await prisma.onlineRegistration.findUnique({
    where: { id: registrationId },
  });

  if (!registration || registration.status !== "EN_ATTENTE") {
    throw new Error("Inscription introuvable ou deja traitee.");
  }

  await prisma.$transaction(async (tx) => {
    const student = await tx.student.create({
      data: {
        firstName: registration.firstName,
        lastName: registration.lastName,
        birthDate: registration.birthDate,
        schoolLevel: registration.schoolLevel,
        parentName: registration.parentName,
        parentPhone: registration.parentPhone,
        parentEmail: registration.parentEmail,
      },
    });

    const subscription = await tx.subscription.create({
      data: {
        studentId: student.id,
        classId,
        startDate,
        expirationDate,
        durationMonths,
        totalSessions,
        remainingSessions: totalSessions,
        amountPaid,
        status: getSubscriptionStatus(expirationDate, totalSessions),
      },
    });

    await tx.studentPayment.create({
      data: {
        studentId: student.id,
        subscriptionId: subscription.id,
        amount: amountPaid,
        method,
        paidAt: startDate,
      },
    });

    await tx.receipt.create({
      data: {
        studentId: student.id,
        subscriptionId: subscription.id,
        amount: amountPaid,
        issuedAt: startDate,
        signedBy: "Administration",
      },
    });

    await tx.onlineRegistration.update({
      where: { id: registration.id },
      data: {
        status: "VALIDEE",
        validatedStudentId: student.id,
      },
    });
  });

  revalidatePath("/dashboard");
  revalidatePath("/inscriptions");
  revalidatePath("/etudiants");
}

export async function refuseOnlineRegistration(formData: FormData) {
  await requireAdminSession();
  const prisma = getPrisma();
  const registrationId = String(formData.get("registrationId") ?? "");
  const refusalNote = String(formData.get("refusalNote") ?? "").trim() || null;

  await prisma.onlineRegistration.update({
    where: { id: registrationId },
    data: {
      status: "REFUSEE",
      refusalNote,
    },
  });

  revalidatePath("/dashboard");
  revalidatePath("/inscriptions");
}
