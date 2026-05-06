"use server";

import { addMonths } from "date-fns";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import {
  PaymentMethod,
  SubscriptionStatus,
} from "@/generated/prisma/client";
import { getPrisma } from "@/lib/prisma";
import { requireAdminSession } from "@/lib/session";
import { normalizeSchoolLevel } from "@/lib/school-levels";
import { getSubscriptionStatus } from "@/lib/status";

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
  const paidAtValue = String(formData.get("paidAt") ?? "");
  const paidAt = paidAtValue ? new Date(paidAtValue) : startDate;
  const durationMonths = Number(formData.get("durationMonths") ?? 1);
  const totalSessions = Number(formData.get("totalSessions") ?? 12);
  const amountPaid = Number(formData.get("amountPaid") ?? 0);
  const method = String(formData.get("method") ?? PaymentMethod.CASH) as PaymentMethod;
  const expirationDate = addMonths(paidAt, durationMonths);
  const status = getSubscriptionStatus(expirationDate, totalSessions);

  if (!firstName || !lastName || !classId || !parentPhone || !schoolLevel) {
    throw new Error("Informations etudiant incompletes.");
  }

  if (!Number.isFinite(amountPaid) || amountPaid < 0) {
    throw new Error("Montant paye invalide. Saisissez un montant positif en DA.");
  }

  if (!Number.isFinite(totalSessions) || totalSessions <= 0 || !Number.isFinite(durationMonths) || durationMonths <= 0) {
    throw new Error("Duree ou nombre de seances invalide.");
  }

  const [level, classItem] = await Promise.all([
    prisma.level.findFirst({
      where: { name: { equals: schoolLevel, mode: "insensitive" }, isActive: true },
    }),
    prisma.class.findFirst({
      where: {
        id: classId,
        isActive: true,
        module: { isActive: true },
        level: { isActive: true },
        teacher: { isActive: true },
      },
      include: { level: true },
    }),
  ]);

  if (!level || !classItem) {
    throw new Error("Niveau ou classe invalide.");
  }

  if (classItem.level.name.toLowerCase() !== level.name.toLowerCase()) {
    throw new Error("Le niveau de l'etudiant doit correspondre au niveau de la classe.");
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
        amountPaid: amountPaid.toFixed(2),
        status,
      },
    });

    await tx.studentPayment.create({
      data: {
        studentId: createdStudent.id,
        subscriptionId: subscription.id,
        amount: amountPaid.toFixed(2),
        method,
        paidAt,
      },
    });

    await tx.receipt.create({
      data: {
        studentId: createdStudent.id,
        subscriptionId: subscription.id,
        amount: amountPaid.toFixed(2),
        issuedAt: paidAt,
        signedBy: "Administration",
      },
    });

    return createdStudent;
  });

  revalidatePath("/dashboard");
  revalidatePath("/etudiants");
  redirect(`/etudiants/${student.id}`);
}

export async function updateStudent(formData: FormData) {
  await requireAdminSession();
  const prisma = getPrisma();
  const studentId = String(formData.get("studentId") ?? "");
  const firstName = String(formData.get("firstName") ?? "").trim();
  const lastName = String(formData.get("lastName") ?? "").trim();
  const birthDate = new Date(String(formData.get("birthDate")));
  const schoolLevel = normalizeSchoolLevel(String(formData.get("schoolLevel") ?? ""));
  const parentName = String(formData.get("parentName") ?? "").trim();
  const parentPhone = String(formData.get("parentPhone") ?? "").trim();
  const parentEmail = String(formData.get("parentEmail") ?? "").trim() || null;
  const notes = String(formData.get("notes") ?? "").trim() || null;

  if (!studentId || !firstName || !lastName || !parentName || !parentPhone || !schoolLevel) {
    throw new Error("Informations etudiant incompletes.");
  }

  const level = await prisma.level.findFirst({
    where: { name: { equals: schoolLevel, mode: "insensitive" }, isActive: true },
  });

  if (!level) {
    throw new Error("Niveau scolaire invalide.");
  }

  await prisma.student.update({
    where: { id: studentId },
    data: {
      firstName,
      lastName,
      birthDate,
      schoolLevel: level.name,
      parentName,
      parentPhone,
      parentEmail,
      notes,
    },
  });

  revalidatePath("/dashboard");
  revalidatePath("/etudiants");
  revalidatePath(`/etudiants/${studentId}`);
}

export async function archiveStudent(formData: FormData) {
  await requireAdminSession();
  const prisma = getPrisma();
  const studentId = String(formData.get("studentId") ?? "");

  if (!studentId) {
    throw new Error("Etudiant invalide.");
  }

  await prisma.$transaction([
    prisma.student.update({
      where: { id: studentId },
      data: { isActive: false },
    }),
    prisma.subscription.updateMany({
      where: {
        studentId,
        status: { in: [SubscriptionStatus.ACTIVE, SubscriptionStatus.EXPIRES_SOON] },
      },
      data: {
        status: SubscriptionStatus.CANCELLED,
        remainingSessions: 0,
      },
    }),
  ]);

  revalidatePath("/dashboard");
  revalidatePath("/etudiants");
  revalidatePath("/presences");
  revalidatePath("/paiements-enseignants");
  redirect("/etudiants");
}

export async function renewSubscription(formData: FormData) {
  await requireAdminSession();
  const prisma = getPrisma();
  const studentId = String(formData.get("studentId") ?? "");
  const classId = String(formData.get("classId") ?? "");
  const startDate = new Date(String(formData.get("startDate")));
  const paidAtValue = String(formData.get("paidAt") ?? "");
  const paidAt = paidAtValue ? new Date(paidAtValue) : startDate;
  const durationMonths = Number(formData.get("durationMonths") ?? 1);
  const totalSessions = Number(formData.get("totalSessions") ?? 12);
  const amountPaid = Number(formData.get("amountPaid") ?? 0);
  const method = String(formData.get("method") ?? PaymentMethod.CASH) as PaymentMethod;
  const expirationDate = addMonths(paidAt, durationMonths);

  if (!studentId || !classId) {
    throw new Error("Etudiant ou classe manquant.");
  }

  if (!Number.isFinite(amountPaid) || amountPaid < 0) {
    throw new Error("Montant paye invalide. Saisissez un montant positif en DA.");
  }

  if (!Number.isFinite(totalSessions) || totalSessions <= 0 || !Number.isFinite(durationMonths) || durationMonths <= 0) {
    throw new Error("Duree ou nombre de seances invalide.");
  }

  const [student, classItem, existingActiveSubscription] = await Promise.all([
    prisma.student.findFirst({
      where: { id: studentId, isActive: true },
    }),
    prisma.class.findFirst({
      where: {
        id: classId,
        isActive: true,
        module: { isActive: true },
        level: { isActive: true },
        teacher: { isActive: true },
      },
      include: { level: true },
    }),
    prisma.subscription.findFirst({
      where: {
        studentId,
        classId,
        status: { in: [SubscriptionStatus.ACTIVE, SubscriptionStatus.EXPIRES_SOON] },
      },
    }),
  ]);

  if (!student || !classItem) {
    throw new Error("Etudiant ou classe invalide.");
  }

  if (existingActiveSubscription) {
    throw new Error("Impossible d'ajouter cette classe: l'etudiant y est deja inscrit avec un abonnement actif.");
  }

  if (classItem.level.name.toLowerCase() !== student.schoolLevel.toLowerCase()) {
    throw new Error("La classe choisie doit correspondre au niveau de l'etudiant.");
  }

  const subscription = await prisma.subscription.create({
    data: {
      studentId,
      classId,
      startDate,
      expirationDate,
      durationMonths,
      totalSessions,
      remainingSessions: totalSessions,
      amountPaid: amountPaid.toFixed(2),
      status: getSubscriptionStatus(expirationDate, totalSessions),
      payments: {
        create: {
          studentId,
          amount: amountPaid.toFixed(2),
          method,
          paidAt,
        },
      },
    },
  });

  await prisma.receipt.create({
    data: {
      studentId,
      subscriptionId: subscription.id,
      amount: amountPaid.toFixed(2),
      issuedAt: paidAt,
      signedBy: "Administration",
    },
  });

  revalidatePath("/dashboard");
  revalidatePath("/etudiants");
  revalidatePath(`/etudiants/${studentId}`);
  revalidatePath("/paiements-enseignants");
}

export async function cancelStudentSubscription(formData: FormData) {
  await requireAdminSession();
  const prisma = getPrisma();
  const studentId = String(formData.get("studentId") ?? "");
  const subscriptionId = String(formData.get("subscriptionId") ?? "");

  if (!studentId || !subscriptionId) {
    throw new Error("Abonnement invalide.");
  }

  const subscription = await prisma.subscription.findFirst({
    where: {
      id: subscriptionId,
      studentId,
      status: { in: [SubscriptionStatus.ACTIVE, SubscriptionStatus.EXPIRES_SOON] },
    },
  });

  if (!subscription) {
    throw new Error("Cette classe est deja retiree ou expiree.");
  }

  await prisma.subscription.update({
    where: { id: subscription.id },
    data: {
      status: SubscriptionStatus.CANCELLED,
      remainingSessions: 0,
    },
  });

  revalidatePath("/dashboard");
  revalidatePath("/etudiants");
  revalidatePath(`/etudiants/${studentId}`);
  revalidatePath("/presences");
  revalidatePath("/paiements-enseignants");
}
