"use server";

import { revalidatePath } from "next/cache";
import { getPrisma } from "@/lib/prisma";
import { requireAdminSession } from "@/lib/session";
import {
  normalizeSchoolLevel,
  resolveSchoolLevelOrder,
  schoolLevelOptions,
} from "@/lib/school-levels";

export async function createModule(formData: FormData) {
  await requireAdminSession();
  const prisma = getPrisma();
  const name = String(formData.get("name") ?? "").trim();
  const color = String(formData.get("color") ?? "").trim() || null;

  if (!name) {
    throw new Error("Nom module obligatoire.");
  }

  const existingModule = await prisma.module.findFirst({
    where: { name: { equals: name, mode: "insensitive" } },
  });

  if (existingModule) {
    await prisma.module.update({
      where: { id: existingModule.id },
      data: { color, isActive: true },
    });
  } else {
    await prisma.module.create({
      data: { name, color },
    });
  }

  revalidatePath("/classes");
  revalidatePath("/inscription");
  revalidatePath("/etudiants/nouveau");
}

export async function createLevel(formData: FormData) {
  await requireAdminSession();
  const prisma = getPrisma();
  const name = normalizeSchoolLevel(String(formData.get("name") ?? ""));
  const orderValue = Number(formData.get("order") || resolveSchoolLevelOrder(name));

  if (!name) {
    throw new Error("Nom niveau obligatoire.");
  }

  const existingLevel = await prisma.level.findFirst({
    where: { name: { equals: name, mode: "insensitive" } },
  });

  if (existingLevel) {
    await prisma.level.update({
      where: { id: existingLevel.id },
      data: { order: orderValue, isActive: true },
    });
  } else {
    await prisma.level.create({
      data: { name, order: orderValue },
    });
  }

  revalidatePath("/classes");
  revalidatePath("/etudiants/nouveau");
}

export async function createStandardLevels() {
  await requireAdminSession();
  const prisma = getPrisma();

  for (const schoolLevel of schoolLevelOptions) {
    const existingLevel = await prisma.level.findFirst({
      where: { name: { equals: schoolLevel.label, mode: "insensitive" } },
    });

    if (existingLevel) {
      await prisma.level.update({
        where: { id: existingLevel.id },
        data: { order: schoolLevel.order, isActive: true },
      });
    } else {
      await prisma.level.create({
        data: {
          name: schoolLevel.label,
          order: schoolLevel.order,
        },
      });
    }
  }

  revalidatePath("/classes");
  revalidatePath("/etudiants/nouveau");
}

export async function createClass(formData: FormData) {
  await requireAdminSession();
  const prisma = getPrisma();
  const moduleId = String(formData.get("moduleId") ?? "");
  const levelId = String(formData.get("levelId") ?? "");
  const teacherId = String(formData.get("teacherId") ?? "");

  if (!moduleId || !levelId || !teacherId) {
    throw new Error("Module, niveau et enseignant sont obligatoires.");
  }

  const [module, level, teacher] = await Promise.all([
    prisma.module.findFirst({ where: { id: moduleId, isActive: true } }),
    prisma.level.findFirst({ where: { id: levelId, isActive: true } }),
    prisma.teacher.findFirst({ where: { id: teacherId, isActive: true } }),
  ]);

  if (!module || !level || !teacher) {
    throw new Error("Module, niveau ou enseignant inactif.");
  }

  await prisma.class.upsert({
    where: {
      moduleId_levelId_teacherId: {
        moduleId,
        levelId,
        teacherId,
      },
    },
    update: {
      monthlyStudentPrice: String(formData.get("monthlyStudentPrice") ?? "0"),
      teacherRatePerStudent: String(formData.get("teacherRatePerStudent") ?? "0"),
      defaultSessionCount: Number(formData.get("defaultSessionCount") ?? 12),
      isActive: true,
    },
    create: {
      moduleId: String(formData.get("moduleId") ?? ""),
      levelId: String(formData.get("levelId") ?? ""),
      teacherId: String(formData.get("teacherId") ?? ""),
      monthlyStudentPrice: String(formData.get("monthlyStudentPrice") ?? "0"),
      teacherRatePerStudent: String(formData.get("teacherRatePerStudent") ?? "0"),
      defaultSessionCount: Number(formData.get("defaultSessionCount") ?? 12),
    },
  });
  revalidatePath("/classes");
  revalidatePath("/dashboard");
  revalidatePath("/etudiants/nouveau");
}

export async function archiveModule(formData: FormData) {
  await requireAdminSession();
  const prisma = getPrisma();
  const moduleId = String(formData.get("moduleId") ?? "");

  if (!moduleId) {
    throw new Error("Module invalide.");
  }

  await prisma.$transaction([
    prisma.module.update({
      where: { id: moduleId },
      data: { isActive: false },
    }),
    prisma.class.updateMany({
      where: { moduleId },
      data: { isActive: false },
    }),
    prisma.classSchedule.updateMany({
      where: { class: { moduleId } },
      data: { isActive: false },
    }),
  ]);

  revalidatePath("/classes");
  revalidatePath("/dashboard");
  revalidatePath("/planning");
  revalidatePath("/inscription");
  revalidatePath("/etudiants/nouveau");
}

export async function archiveLevel(formData: FormData) {
  await requireAdminSession();
  const prisma = getPrisma();
  const levelId = String(formData.get("levelId") ?? "");

  if (!levelId) {
    throw new Error("Niveau invalide.");
  }

  await prisma.$transaction([
    prisma.level.update({
      where: { id: levelId },
      data: { isActive: false },
    }),
    prisma.class.updateMany({
      where: { levelId },
      data: { isActive: false },
    }),
    prisma.classSchedule.updateMany({
      where: { class: { levelId } },
      data: { isActive: false },
    }),
  ]);

  revalidatePath("/classes");
  revalidatePath("/dashboard");
  revalidatePath("/planning");
  revalidatePath("/inscription");
  revalidatePath("/etudiants/nouveau");
}

export async function archiveClass(formData: FormData) {
  await requireAdminSession();
  const prisma = getPrisma();
  const classId = String(formData.get("classId") ?? "");

  if (!classId) {
    throw new Error("Classe invalide.");
  }

  await prisma.$transaction([
    prisma.class.update({
      where: { id: classId },
      data: { isActive: false },
    }),
    prisma.classSchedule.updateMany({
      where: { classId },
      data: { isActive: false },
    }),
  ]);

  revalidatePath("/classes");
  revalidatePath("/dashboard");
  revalidatePath("/planning");
  revalidatePath("/presences");
  revalidatePath("/paiements-enseignants");
  revalidatePath("/etudiants");
  revalidatePath("/etudiants/nouveau");
}
