"use server";

import { revalidatePath } from "next/cache";
import { PaymentMethod, PayrollStatus, SubscriptionStatus } from "@/generated/prisma/client";
import { getPrisma } from "@/lib/prisma";
import { requireAdminSession } from "@/lib/session";

function payrollStatus(grossDue: number, amountPaid: number) {
  if (amountPaid >= grossDue && grossDue > 0) return PayrollStatus.PAID;
  if (amountPaid > 0) return PayrollStatus.PARTIAL;
  return PayrollStatus.DRAFT;
}

export async function generateTeacherPayroll(formData: FormData) {
  await requireAdminSession();
  const prisma = getPrisma();
  const year = Number(formData.get("year"));
  const month = Number(formData.get("month"));
  const forceRecalculate = formData.get("forceRecalculate") === "on";
  const monthStart = new Date(year, month - 1, 1);
  const monthEnd = new Date(year, month, 0, 23, 59, 59);

  const teachers = await prisma.teacher.findMany({
    where: { isActive: true },
    include: {
      classes: {
        include: {
          subscriptions: {
            where: {
              startDate: { lte: monthEnd },
              expirationDate: { gte: monthStart },
              status: { in: [SubscriptionStatus.ACTIVE, SubscriptionStatus.EXPIRES_SOON] },
            },
          },
        },
      },
    },
  });

  await prisma.$transaction(async (tx) => {
    for (const teacher of teachers) {
      const lines = teacher.classes
        .map((classItem) => {
          const activeStudents = classItem.subscriptions.length;
          const rate = Number(classItem.teacherRatePerStudent);
          const subtotal = activeStudents * rate;

          return {
            classId: classItem.id,
            activeStudents,
            ratePerStudent: String(rate),
            subtotal: String(subtotal),
          };
        })
        .filter((line) => Number(line.subtotal) > 0);

      const grossDue = lines.reduce((sum, line) => sum + Number(line.subtotal), 0);

      if (grossDue <= 0) {
        continue;
      }

      const existingPeriod = await tx.teacherPayrollPeriod.findUnique({
        where: {
          teacherId_year_month: {
            teacherId: teacher.id,
            year,
            month,
          },
        },
      });

      const amountPaid = Number(existingPeriod?.amountPaid ?? 0);

      if (existingPeriod?.lockedAt && !forceRecalculate) {
        continue;
      }

      const period = existingPeriod
        ? await tx.teacherPayrollPeriod.update({
            where: { id: existingPeriod.id },
            data: {
              grossDue: String(grossDue),
              status: payrollStatus(grossDue, amountPaid),
            },
          })
        : await tx.teacherPayrollPeriod.create({
            data: {
              teacherId: teacher.id,
              year,
              month,
              grossDue: String(grossDue),
              status: PayrollStatus.DRAFT,
            },
          });

      await tx.teacherPayrollLine.deleteMany({
        where: { payrollPeriodId: period.id },
      });

      await tx.teacherPayrollLine.createMany({
        data: lines.map((line) => ({
          payrollPeriodId: period.id,
          ...line,
        })),
      });
    }
  });

  revalidatePath("/paiements-enseignants");
  revalidatePath("/dashboard");
}

export async function updatePayrollLine(formData: FormData) {
  await requireAdminSession();
  const prisma = getPrisma();
  const lineId = String(formData.get("lineId") ?? "");
  const payrollPeriodId = String(formData.get("payrollPeriodId") ?? "");
  const activeStudents = Number(formData.get("activeStudents") ?? 0);
  const ratePerStudent = Number(formData.get("ratePerStudent") ?? 0);

  if (!lineId || !payrollPeriodId || activeStudents < 0 || ratePerStudent < 0) {
    throw new Error("Correction ligne invalide.");
  }

  await prisma.$transaction(async (tx) => {
    await tx.teacherPayrollLine.update({
      where: { id: lineId },
      data: {
        activeStudents,
        ratePerStudent: String(ratePerStudent),
        subtotal: String(activeStudents * ratePerStudent),
      },
    });

    const period = await tx.teacherPayrollPeriod.findUnique({
      where: { id: payrollPeriodId },
      include: { lines: true },
    });

    if (!period) {
      throw new Error("Periode introuvable.");
    }

    const grossDue = period.lines.reduce((sum, line) => sum + Number(line.subtotal), 0);
    const amountPaid = Number(period.amountPaid);

    await tx.teacherPayrollPeriod.update({
      where: { id: payrollPeriodId },
      data: {
        grossDue: String(grossDue),
        status: payrollStatus(grossDue, amountPaid),
        lockedAt: amountPaid >= grossDue && grossDue > 0 ? (period.lockedAt ?? new Date()) : null,
      },
    });
  });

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

  if (amount <= 0) {
    throw new Error("Montant invalide.");
  }

  await prisma.$transaction(async (tx) => {
    await tx.teacherPayment.create({
      data: {
        teacherId,
        payrollPeriodId,
        amount: String(amount),
        method,
        paidAt,
        notes,
      },
    });

    const period = await tx.teacherPayrollPeriod.update({
      where: { id: payrollPeriodId },
      data: {
        amountPaid: { increment: amount },
      },
    });

    await tx.teacherPayrollPeriod.update({
      where: { id: payrollPeriodId },
      data: {
        status: payrollStatus(Number(period.grossDue), Number(period.amountPaid)),
        lockedAt:
          Number(period.amountPaid) >= Number(period.grossDue)
            ? new Date()
            : null,
      },
    });
  });

  revalidatePath("/paiements-enseignants");
  revalidatePath("/dashboard");
}
