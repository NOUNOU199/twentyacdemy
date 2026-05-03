"use server";

import { revalidatePath } from "next/cache";
import { getPrisma } from "@/lib/prisma";

export async function createTeacher(formData: FormData) {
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
