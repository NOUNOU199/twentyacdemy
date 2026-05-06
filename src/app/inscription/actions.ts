"use server";

import { redirect } from "next/navigation";
import { getPrisma } from "@/lib/prisma";
import { normalizeSchoolLevel } from "@/lib/school-levels";

export async function submitOnlineRegistration(formData: FormData) {
  const prisma = getPrisma();
  const requestedModules = formData.getAll("modules").map(String).filter(Boolean);
  const schoolLevel = normalizeSchoolLevel(String(formData.get("schoolLevel") ?? ""));

  if (requestedModules.length === 0) {
    throw new Error("Veuillez choisir au moins un module.");
  }

  if (!schoolLevel) {
    throw new Error("Veuillez choisir un niveau scolaire.");
  }

  const level = await prisma.level.findFirst({
    where: { name: { equals: schoolLevel, mode: "insensitive" }, isActive: true },
  });

  if (!level) {
    throw new Error("Niveau scolaire invalide.");
  }

  await prisma.onlineRegistration.create({
    data: {
      firstName: String(formData.get("firstName") ?? "").trim(),
      lastName: String(formData.get("lastName") ?? "").trim(),
      birthDate: new Date(String(formData.get("birthDate"))),
      schoolLevel,
      requestedModules: requestedModules.map((module) => ({ module })),
      parentName: String(formData.get("parentName") ?? "").trim(),
      parentPhone: String(formData.get("parentPhone") ?? "").trim(),
      parentEmail: String(formData.get("parentEmail") ?? "").trim() || null,
      message: String(formData.get("message") ?? "").trim() || null,
    },
  });

  redirect("/inscription/merci");
}
