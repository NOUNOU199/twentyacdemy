"use server";

import { revalidatePath } from "next/cache";
import { PaymentMethod, PayrollStatus, SubscriptionStatus } from "@/generated/prisma/client";
import { getPrisma } from "@/lib/prisma";
import { requireAdminSession } from "@/lib/session";

function getMonthRange(year: number, month: number) {
  const monthStart = new Date(year, month - 1, 1);
  const monthEnd = new Date(year, month, 0, 23, 59, 59);

  return { monthStart, monthEnd };
}

function decimalString(value: number) {
  return value.toFixed(2);
}

function payrollStatus(grossDue: number, amountPaid: number) {
  if (amountPaid >= grossDue && grossDue > 0) return PayrollStatus.PAID;
  if (amountPaid > 0) return PayrollStatus.PARTIAL;
  return PayrollStatus.DRAFT;
}

async function syncTeacherPayrollPeriod({
  teacherId,
  year,
  month,
  forceRecalculate,
}: {
  teacherId: string;
  year: number;
  month: number;
  forceRecalculate: boolean;
}) {
  const prisma = getPrisma();
  const { monthStart } = getMonthRange(year, month);

  const teacher = await prisma.teacher.findFirst({
    where: { id: teacherId, isActive: true },
    include: {
      classes: {
        where: {
          isActive: true,
          module: { isActive: true },
          level: { isActive: true },
        },
        include: {
          module: true,
          level: true,
          subscriptions: {
            where: {
              student: { isActive: true },
              status: { not: SubscriptionStatus.CANCELLED },
              startDate: { lte: monthStart },
              expirationDate: { gte: monthStart },
            },
          },
        },
      },
    },
  });

  if (!teacher) {
    throw new Error("Enseignant introuvable.");
  }

  const lines = teacher.classes
    .map((classItem) => {
      const activeStudents = classItem.subscriptions.length;
      const ratePerStudent = Number(classItem.teacherRatePerStudent);
      const subtotal = activeStudents * ratePerStudent;

      return {
        classId: classItem.id,
        activeStudents,
        ratePerStudent,
        subtotal,
      };
    })
    .filter((line) => line.activeStudents > 0);

  const grossDue = lines.reduce((sum, line) => sum + line.subtotal, 0);

  return prisma.$transaction(async (tx) => {
    const existingPeriod = await tx.teacherPayrollPeriod.findUnique({
      where: {
        teacherId_year_month: {
          teacherId,
          year,
          month,
        },
      },
    });

    if (existingPeriod?.lockedAt && !forceRecalculate) {
      return existingPeriod.id;
    }

    if (!existingPeriod && grossDue <= 0) {
      return null;
    }

    const amountPaid = Number(existingPeriod?.amountPaid ?? 0);

    const period = existingPeriod
      ? await tx.teacherPayrollPeriod.update({
          where: { id: existingPeriod.id },
          data: {
            grossDue: decimalString(grossDue),
            status: payrollStatus(grossDue, amountPaid),
            lockedAt:
              amountPaid >= grossDue && grossDue > 0
                ? (existingPeriod.lockedAt ?? new Date())
                : null,
          },
        })
      : await tx.teacherPayrollPeriod.create({
          data: {
            teacherId,
            year,
            month,
            grossDue: decimalString(grossDue),
            amountPaid: "0",
            status: PayrollStatus.DRAFT,
          },
        });

    await tx.teacherPayrollLine.deleteMany({
      where: { payrollPeriodId: period.id },
    });

    if (lines.length > 0) {
      await tx.teacherPayrollLine.createMany({
        data: lines.map((line) => ({
          payrollPeriodId: period.id,
          classId: line.classId,
          activeStudents: line.activeStudents,
          ratePerStudent: decimalString(line.ratePerStudent),
          subtotal: decimalString(line.subtotal),
        })),
      });
    }

    return period.id;
  });
}

export async function generateTeacherPayroll(formData: FormData) {
  await requireAdminSession();
  const prisma = getPrisma();
  const year = Number(formData.get("year") ?? new Date().getFullYear());
  const month = Number(formData.get("month") ?? new Date().getMonth() + 1);
  const teacherId = String(formData.get("teacherId") ?? "");
  const forceRecalculate = formData.get("forceRecalculate") === "on";

  const teachers = await prisma.teacher.findMany({
    where: {
      isActive: true,
      ...(teacherId ? { id: teacherId } : {}),
    },
    select: { id: true },
    orderBy: [{ lastName: "asc" }, { firstName: "asc" }],
  });

  for (const teacher of teachers) {
    await syncTeacherPayrollPeriod({
      teacherId: teacher.id,
      year,
      month,
      forceRecalculate,
    });
  }

  revalidatePath("/paiements-enseignants");
  revalidatePath("/dashboard");
}

export async function recordTeacherPayment(formData: FormData) {
  await requireAdminSession();
  const prisma = getPrisma();
  const payrollPeriodId = String(formData.get("payrollPeriodId") ?? "");
  const teacherId = String(formData.get("teacherId") ?? "");
  const amount = Number(formData.get("amount") ?? 0);
  const method = String(formData.get("method") ?? PaymentMethod.CASH) as PaymentMethod;
  const paidAtValue = String(formData.get("paidAt") ?? "");
  const paidAt = paidAtValue ? new Date(paidAtValue) : new Date();
  const notes = String(formData.get("notes") ?? "").trim() || null;

  if (!payrollPeriodId || !teacherId || amount <= 0) {
    throw new Error("Paiement invalide.");
  }

  await prisma.$transaction(async (tx) => {
    const period = await tx.teacherPayrollPeriod.findFirst({
      where: { id: payrollPeriodId, teacherId },
    });

    if (!period) {
      throw new Error("Periode de paie introuvable.");
    }

    const grossDue = Number(period.grossDue);
    const currentPaid = Number(period.amountPaid);
    const remaining = Math.max(0, grossDue - currentPaid);

    if (amount > remaining && remaining > 0) {
      throw new Error("Le montant depasse le reste a payer.");
    }

    await tx.teacherPayment.create({
      data: {
        teacherId,
        payrollPeriodId,
        amount: decimalString(amount),
        method,
        paidAt,
        notes,
      },
    });

    const nextAmountPaid = currentPaid + amount;

    await tx.teacherPayrollPeriod.update({
      where: { id: payrollPeriodId },
      data: {
        amountPaid: decimalString(nextAmountPaid),
        status: payrollStatus(grossDue, nextAmountPaid),
        lockedAt: nextAmountPaid >= grossDue && grossDue > 0 ? new Date() : null,
      },
    });
  });

  revalidatePath("/paiements-enseignants");
  revalidatePath("/dashboard");
}
