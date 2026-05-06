"use server";

import { revalidatePath } from "next/cache";
import { getPrisma } from "@/lib/prisma";
import { requireAdminSession } from "@/lib/session";

export async function createTeacher(formData: FormData) {
  await requireAdminSession();
  const prisma = getPrisma();

  await prisma.teacher.create({
    data: {
      firstName: String(formData.get("firstName") ?? "").trim(),
      lastName: String(formData.get("lastName") ?? "").trim(),
      phone: String(formData.get("phone") ?? "").trim() || null,
      email: String(formData.get("email") ?? "").trim() || null,
    },
  });

  revalidatePath("/enseignants");
  revalidatePath("/classes");
}

export async function archiveTeacher(formData: FormData) {
  await requireAdminSession();
  const prisma = getPrisma();
  const teacherId = String(formData.get("teacherId") ?? "");

  if (!teacherId) {
    throw new Error("Enseignant invalide.");
  }

  await prisma.$transaction([
    prisma.teacher.update({
      where: { id: teacherId },
      data: { isActive: false },
    }),
    prisma.class.updateMany({
      where: { teacherId },
      data: { isActive: false },
    }),
    prisma.classSchedule.updateMany({
      where: { class: { teacherId } },
      data: { isActive: false },
    }),
  ]);

  revalidatePath("/enseignants");
  revalidatePath("/classes");
  revalidatePath("/planning");
  revalidatePath("/etudiants/nouveau");
}
