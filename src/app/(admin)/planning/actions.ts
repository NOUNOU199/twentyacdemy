"use server";

import { revalidatePath } from "next/cache";
import { getPrisma } from "@/lib/prisma";
import { requireAdminSession } from "@/lib/session";

function normalizeTime(value: FormDataEntryValue | null) {
  return String(value ?? "").trim();
}

function parseDayOfWeek(value: FormDataEntryValue | null) {
  const dayOfWeek = Number(value ?? 0);

  if (dayOfWeek < 1 || dayOfWeek > 7) {
    throw new Error("Jour invalide.");
  }

  return dayOfWeek;
}

function validateScheduleTime(startTime: string, endTime: string) {
  if (!startTime || !endTime) {
    throw new Error("Horaire obligatoire.");
  }

  if (startTime >= endTime) {
    throw new Error("L'heure de fin doit etre apres l'heure de debut.");
  }
}

async function assertRoomIsAvailable({
  dayOfWeek,
  startTime,
  endTime,
  room,
  scheduleId,
}: {
  dayOfWeek: number;
  startTime: string;
  endTime: string;
  room: string | null;
  scheduleId?: string;
}) {
  if (!room) return;

  const prisma = getPrisma();
  const conflictingSchedule = await prisma.classSchedule.findFirst({
    where: {
      isActive: true,
      dayOfWeek,
      room: { equals: room, mode: "insensitive" },
      id: scheduleId ? { not: scheduleId } : undefined,
      startTime: { lt: endTime },
      endTime: { gt: startTime },
    },
    include: {
      class: {
        include: {
          module: true,
          level: true,
          teacher: true,
        },
      },
    },
  });

  if (conflictingSchedule) {
    throw new Error(
      `Salle deja occupee par ${conflictingSchedule.class.module.name} - ${conflictingSchedule.class.level.name}.`,
    );
  }
}

export async function createScheduleSlot(formData: FormData) {
  await requireAdminSession();
  const prisma = getPrisma();
  const classId = String(formData.get("classId") ?? "");
  const dayOfWeek = parseDayOfWeek(formData.get("dayOfWeek"));
  const startTime = normalizeTime(formData.get("startTime"));
  const endTime = normalizeTime(formData.get("endTime"));
  const room = String(formData.get("room") ?? "").trim() || null;
  const notes = String(formData.get("notes") ?? "").trim() || null;

  validateScheduleTime(startTime, endTime);

  if (!classId) {
    throw new Error("Classe obligatoire.");
  }

  const classItem = await prisma.class.findFirst({
    where: {
      id: classId,
      isActive: true,
      module: { isActive: true },
      level: { isActive: true },
      teacher: { isActive: true },
    },
    select: { id: true },
  });

  if (!classItem) {
    throw new Error("Classe invalide ou inactive.");
  }

  await assertRoomIsAvailable({ dayOfWeek, startTime, endTime, room });

  await prisma.classSchedule.upsert({
    where: {
      classId_dayOfWeek_startTime: {
        classId,
        dayOfWeek,
        startTime,
      },
    },
    update: {
      endTime,
      room,
      notes,
      isActive: true,
    },
    create: {
      classId,
      dayOfWeek,
      startTime,
      endTime,
      room,
      notes,
    },
  });

  revalidatePath("/planning");
}

export async function updateScheduleSlot(formData: FormData) {
  await requireAdminSession();
  const prisma = getPrisma();
  const scheduleId = String(formData.get("scheduleId") ?? "");
  const classId = String(formData.get("classId") ?? "");
  const dayOfWeek = parseDayOfWeek(formData.get("dayOfWeek"));
  const startTime = normalizeTime(formData.get("startTime"));
  const endTime = normalizeTime(formData.get("endTime"));
  const room = String(formData.get("room") ?? "").trim() || null;
  const notes = String(formData.get("notes") ?? "").trim() || null;

  validateScheduleTime(startTime, endTime);

  if (!scheduleId || !classId) {
    throw new Error("Creneau invalide.");
  }

  const classItem = await prisma.class.findFirst({
    where: {
      id: classId,
      isActive: true,
      module: { isActive: true },
      level: { isActive: true },
      teacher: { isActive: true },
    },
    select: { id: true },
  });

  if (!classItem) {
    throw new Error("Classe invalide ou inactive.");
  }

  await assertRoomIsAvailable({ dayOfWeek, startTime, endTime, room, scheduleId });

  await prisma.classSchedule.update({
    where: { id: scheduleId },
    data: {
      classId,
      dayOfWeek,
      startTime,
      endTime,
      room,
      notes,
      isActive: true,
    },
  });

  revalidatePath("/planning");
}

export async function deleteScheduleSlot(formData: FormData) {
  await requireAdminSession();
  const prisma = getPrisma();
  const scheduleId = String(formData.get("scheduleId") ?? "");

  if (!scheduleId) {
    throw new Error("Creneau invalide.");
  }

  await prisma.classSchedule.update({
    where: { id: scheduleId },
    data: { isActive: false },
  });

  revalidatePath("/planning");
}
