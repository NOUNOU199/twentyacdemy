"use server";

import { addMonths } from "date-fns";
import { revalidatePath } from "next/cache";
import { OnlineRegistrationStatus, PaymentMethod } from "@/generated/prisma/client";
import { getPrisma } from "@/lib/prisma";
import { requireAdminSession } from "@/lib/session";
import { getSubscriptionStatus } from "@/lib/status";

export async function validateOnlineRegistration(formData: FormData) {
  await requireAdminSession();
  const prisma = getPrisma();
  const registrationId = String(formData.get("registrationId") ?? "");
  const classId = String(formData.get("classId") ?? "");
  const amountPaid = Number(formData.get("amountPaid") ?? 0);
  const totalSessions = Number(formData.get("totalSessions") ?? 12);
  const durationMonths = Number(formData.get("durationMonths") ?? 1);
  const startDate = new Date(String(formData.get("startDate")));
  const expirationDate = addMonths(startDate, durationMonths);
  const method = String(formData.get("method") ?? PaymentMethod.CASH) as PaymentMethod;

  if (!Number.isFinite(amountPaid) || amountPaid < 0) {
    throw new Error("Montant paye invalide. Saisissez un montant positif en DA.");
  }

  if (!Number.isFinite(totalSessions) || totalSessions <= 0 || !Number.isFinite(durationMonths) || durationMonths <= 0) {
    throw new Error("Duree ou nombre de seances invalide.");
  }

  const registration = await prisma.onlineRegistration.findUnique({
    where: { id: registrationId },
  });

  if (!registration || registration.status !== OnlineRegistrationStatus.EN_ATTENTE) {
    throw new Error("Inscription introuvable ou deja traitee. Une demande validee ne peut plus etre refusee ni revalidee.");
  }

  const classItem = await prisma.class.findFirst({
    where: {
      id: classId,
      isActive: true,
      module: { isActive: true },
      level: { isActive: true },
      teacher: { isActive: true },
    },
    include: { level: true },
  });

  if (!classItem) {
    throw new Error("Classe invalide ou inactive.");
  }

  if (classItem.level.name.toLowerCase() !== registration.schoolLevel.toLowerCase()) {
    throw new Error("La classe choisie ne correspond pas au niveau demande.");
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
        amountPaid: amountPaid.toFixed(2),
        status: getSubscriptionStatus(expirationDate, totalSessions),
      },
    });

    await tx.studentPayment.create({
      data: {
        studentId: student.id,
        subscriptionId: subscription.id,
        amount: amountPaid.toFixed(2),
        method,
        paidAt: startDate,
      },
    });

    await tx.receipt.create({
      data: {
        studentId: student.id,
        subscriptionId: subscription.id,
        amount: amountPaid.toFixed(2),
        issuedAt: startDate,
        signedBy: "Administration",
      },
    });

    await tx.onlineRegistration.update({
      where: { id: registration.id },
      data: {
        status: OnlineRegistrationStatus.VALIDEE,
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

  const registration = await prisma.onlineRegistration.findUnique({
    where: { id: registrationId },
  });

  if (!registration || registration.status !== OnlineRegistrationStatus.EN_ATTENTE) {
    throw new Error("Refus impossible: cette demande est deja traitee. Si elle a ete validee, l'etudiant est deja ajoute et doit rester dans l'historique.");
  }

  await prisma.onlineRegistration.update({
    where: { id: registrationId },
    data: {
      status: OnlineRegistrationStatus.REFUSEE,
      refusalNote,
    },
  });

  revalidatePath("/dashboard");
  revalidatePath("/inscriptions");
}
