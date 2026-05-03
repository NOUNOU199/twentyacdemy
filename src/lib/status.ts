import { SubscriptionStatus } from "@/generated/prisma/client";

export function getSubscriptionStatus(expirationDate: Date, remainingSessions: number) {
  const today = new Date();
  const inSevenDays = new Date(today);
  inSevenDays.setDate(today.getDate() + 7);

  if (expirationDate < today || remainingSessions <= 0) {
    return SubscriptionStatus.EXPIRED;
  }

  if (expirationDate <= inSevenDays) {
    return SubscriptionStatus.EXPIRES_SOON;
  }

  return SubscriptionStatus.ACTIVE;
}

export function statusLabel(status: SubscriptionStatus) {
  if (status === SubscriptionStatus.ACTIVE) return "Actif";
  if (status === SubscriptionStatus.EXPIRES_SOON) return "Expire bientot";
  if (status === SubscriptionStatus.EXPIRED) return "Expire";
  return "Annule";
}

export function statusClasses(status: SubscriptionStatus | string) {
  if (status === SubscriptionStatus.ACTIVE || status === "Actif") {
    return "border-emerald-200 bg-emerald-50 text-emerald-700";
  }

  if (status === SubscriptionStatus.EXPIRES_SOON || status === "Expire bientot") {
    return "border-amber-200 bg-amber-50 text-amber-700";
  }

  if (status === SubscriptionStatus.EXPIRED || status === "Expire") {
    return "border-red-200 bg-red-50 text-red-700";
  }

  return "border-slate-200 bg-slate-50 text-slate-700";
}
