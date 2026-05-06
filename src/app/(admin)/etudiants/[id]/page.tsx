import Link from "next/link";
import { notFound } from "next/navigation";
import { Check, FileText, RefreshCcw, Trash2, UserRoundPen, X } from "lucide-react";
import { AttendanceStatus, PaymentMethod } from "@/generated/prisma/client";
import {
  archiveStudent,
  cancelStudentSubscription,
  renewSubscription,
  updateStudent,
} from "@/app/(admin)/etudiants/actions";
import { ConfirmSubmitButton } from "@/components/confirm-submit-button";
import { formatDa, formatDate, fullName } from "@/lib/format";
import { getPrisma } from "@/lib/prisma";
import { statusClasses, statusLabel } from "@/lib/status";

export const dynamic = "force-dynamic";

type StudentDetailsProps = {
  params: Promise<{ id: string }>;
};

function attendanceBadge(status: AttendanceStatus) {
  if (status === AttendanceStatus.ABSENT) {
    return {
      label: "Absent",
      className: "border-red-200 bg-red-50 text-red-700",
      icon: <X className="size-3.5" />,
    };
  }

  return {
    label: "Present",
    className: "border-emerald-200 bg-emerald-50 text-emerald-700",
    icon: <Check className="size-3.5" />,
  };
}

export default async function StudentDetailsPage({ params }: StudentDetailsProps) {
  const { id } = await params;
  const prisma = getPrisma();

  const [student, classes, levels] = await Promise.all([
    prisma.student.findUnique({
      where: { id },
      include: {
        subscriptions: {
          orderBy: { createdAt: "desc" },
          include: {
            class: {
              include: {
                module: true,
                level: true,
                teacher: true,
              },
            },
            attendances: {
              orderBy: { attendedAt: "desc" },
            },
          },
        },
        payments: { orderBy: { paidAt: "desc" } },
        attendances: { orderBy: { attendedAt: "desc" }, take: 8 },
        receipts: { orderBy: { issuedAt: "desc" } },
      },
    }),
    prisma.class.findMany({
      where: {
        isActive: true,
        module: { isActive: true },
        level: { isActive: true },
        teacher: { isActive: true },
      },
      include: { module: true, level: true, teacher: true },
      orderBy: [{ module: { name: "asc" } }, { level: { order: "asc" } }],
    }),
    prisma.level.findMany({
      where: { isActive: true },
      orderBy: [{ order: "asc" }, { name: "asc" }],
    }),
  ]);

  if (!student) {
    notFound();
  }

  const matchingClasses = classes.filter(
    (classItem) => classItem.level.name.toLowerCase() === student.schoolLevel.toLowerCase(),
  );
  const activeClassIds = new Set(
    student.subscriptions
      .filter((subscription) => subscription.status !== "EXPIRED" && subscription.status !== "CANCELLED")
      .map((subscription) => subscription.classId),
  );
  const subscribableClasses = matchingClasses.filter((classItem) => !activeClassIds.has(classItem.id));
  const birthDateValue = student.birthDate.toISOString().slice(0, 10);

  return (
    <main>
      <header className="border-b border-[var(--line)] bg-white px-5 py-4 max-sm:px-4">
        <Link href="/etudiants" prefetch={false} className="text-sm font-medium text-[var(--brand-blue)]">
          Retour aux etudiants
        </Link>
        <div className="mt-3 flex items-start justify-between gap-4 max-md:flex-col">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-[var(--brand-blue)]">
              Fiche etudiant
            </p>
            <div className="mt-2 flex flex-wrap items-center gap-3">
              <h1 className="text-2xl font-semibold">{fullName(student)}</h1>
              <details className="group relative">
                <summary className="flex min-h-10 cursor-pointer list-none items-center gap-2 rounded-md border border-[var(--line)] bg-white px-3 text-sm font-semibold shadow-sm hover:bg-slate-50 [&::-webkit-details-marker]:hidden">
                  <UserRoundPen className="size-4 text-[var(--brand-blue)]" />
                  Modifier info etudiant
                </summary>
                <div className="absolute left-0 z-30 mt-2 w-[min(90vw,430px)] rounded-lg border border-[var(--line)] bg-white p-4 shadow-xl">
                  <form action={updateStudent}>
                    <input type="hidden" name="studentId" value={student.id} />
                    <div className="grid grid-cols-2 gap-3 max-sm:grid-cols-1">
                      <label className="text-sm font-medium">
                        Prenom
                        <input name="firstName" required defaultValue={student.firstName} className="mt-1 h-10 w-full rounded-md border border-[var(--line)] px-3" />
                      </label>
                      <label className="text-sm font-medium">
                        Nom
                        <input name="lastName" required defaultValue={student.lastName} className="mt-1 h-10 w-full rounded-md border border-[var(--line)] px-3" />
                      </label>
                    </div>
                    <label className="mt-3 block text-sm font-medium">
                      Date naissance
                      <input type="date" name="birthDate" required defaultValue={birthDateValue} className="mt-1 h-10 w-full rounded-md border border-[var(--line)] px-3" />
                    </label>
                    <label className="mt-3 block text-sm font-medium">
                      Niveau
                      <select name="schoolLevel" defaultValue={student.schoolLevel} required className="mt-1 h-10 w-full rounded-md border border-[var(--line)] bg-white px-3">
                        {levels.map((level) => (
                          <option key={level.id} value={level.name}>
                            {level.name}
                          </option>
                        ))}
                      </select>
                    </label>
                    <label className="mt-3 block text-sm font-medium">
                      Parent
                      <input name="parentName" required defaultValue={student.parentName} className="mt-1 h-10 w-full rounded-md border border-[var(--line)] px-3" />
                    </label>
                    <label className="mt-3 block text-sm font-medium">
                      Telephone
                      <input name="parentPhone" required defaultValue={student.parentPhone} className="mt-1 h-10 w-full rounded-md border border-[var(--line)] px-3" />
                    </label>
                    <label className="mt-3 block text-sm font-medium">
                      Email
                      <input type="email" name="parentEmail" defaultValue={student.parentEmail ?? ""} className="mt-1 h-10 w-full rounded-md border border-[var(--line)] px-3" />
                    </label>
                    <label className="mt-3 block text-sm font-medium">
                      Notes
                      <textarea name="notes" rows={3} defaultValue={student.notes ?? ""} className="mt-1 w-full rounded-md border border-[var(--line)] p-3" />
                    </label>
                    <button disabled={!student.isActive} className="mt-3 h-10 w-full rounded-md bg-[var(--brand-blue)] font-semibold text-white disabled:bg-slate-300">
                      Enregistrer
                    </button>
                  </form>
                </div>
              </details>
            </div>
            <p className="mt-1 text-sm text-[var(--muted)]">
              {student.schoolLevel} - parent: {student.parentName} - {student.parentPhone}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            {!student.isActive ? (
              <span className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm font-semibold text-red-700">
                Etudiant archive
              </span>
            ) : null}
            {student.receipts[0] ? (
              <Link
                href={`/api/receipts/${student.receipts[0].id}`}
                prefetch={false}
                target="_blank"
                className="flex h-10 items-center gap-2 rounded-md border border-[var(--line)] bg-white px-4 text-sm font-semibold"
              >
                <FileText className="size-4" />
                Dernier recu
              </Link>
            ) : null}
            {student.isActive ? (
              <form action={archiveStudent}>
                <input type="hidden" name="studentId" value={student.id} />
                <ConfirmSubmitButton
                  title="Supprimer cet etudiant ?"
                  message="L'etudiant sera archive et masque des listes actives. Ses paiements, presences et abonnements restent conserves dans la base."
                  confirmLabel="Supprimer"
                  className="flex h-10 items-center gap-2 rounded-md border border-red-200 bg-red-50 px-4 text-sm font-semibold text-red-700 hover:bg-red-100"
                >
                  <Trash2 className="size-4" />
                  Supprimer
                </ConfirmSubmitButton>
              </form>
            ) : null}
          </div>
        </div>
      </header>

      <div className="grid grid-cols-[1fr_360px] gap-4 px-5 py-4 max-xl:grid-cols-1 max-sm:px-4">
        <section className="space-y-4">
          <div className="rounded-lg border border-[var(--line)] bg-white shadow-sm">
            <div className="border-b border-[var(--line)] px-4 py-3">
              <h2 className="font-semibold">Classes et abonnements</h2>
              <p className="text-sm text-[var(--muted)]">
                Les classes retirees restent visibles pour garder l&apos;historique.
              </p>
            </div>
            <div className="divide-y divide-[var(--line)]">
              {student.subscriptions.map((subscription) => {
                const consumedSessions = Math.max(
                  0,
                  subscription.totalSessions - subscription.remainingSessions,
                );
                const progressPercent =
                  subscription.totalSessions > 0
                    ? Math.min(100, Math.round((consumedSessions / subscription.totalSessions) * 100))
                    : 0;

                return (
                <div key={subscription.id} className="px-4 py-3">
                  <div className="flex items-start justify-between gap-3 max-sm:flex-col">
                    <div>
                      <p className="font-semibold">
                        {subscription.class.module.name} - {subscription.class.level.name}
                      </p>
                      <p className="text-sm text-[var(--muted)]">
                        Pr. {fullName(subscription.class.teacher)} - du {formatDate(subscription.startDate)} au {formatDate(subscription.expirationDate)}
                      </p>
                    </div>
                    <span className={`rounded-md border px-2.5 py-1 text-xs font-semibold ${statusClasses(subscription.status)}`}>
                      {statusLabel(subscription.status)}
                    </span>
                  </div>
                  <div className="mt-3 grid grid-cols-3 gap-3 text-sm max-lg:grid-cols-2 max-md:grid-cols-1">
                    <div className="rounded-md bg-slate-50 p-3">
                      <p className="text-[var(--muted)]">Seances restantes</p>
                      <p className="font-mono text-lg font-semibold">
                        {subscription.remainingSessions} / {subscription.totalSessions}
                      </p>
                      <div className="mt-2 h-2 rounded-full bg-slate-200">
                        <div
                          className="h-2 rounded-full bg-[var(--brand-blue)]"
                          style={{ width: `${progressPercent}%` }}
                        />
                      </div>
                    </div>
                    <div className="rounded-md bg-slate-50 p-3">
                      <p className="text-[var(--muted)]">Seances consommees</p>
                      <p className="font-mono text-lg font-semibold">{consumedSessions}</p>
                      <p className="mt-1 text-xs text-[var(--muted)]">
                        {subscription.attendances.length} dates enregistrees
                      </p>
                    </div>
                    <div className="rounded-md bg-slate-50 p-3">
                      <p className="text-[var(--muted)]">Montant paye</p>
                      <p className="font-mono text-lg font-semibold">{formatDa(subscription.amountPaid)}</p>
                    </div>
                  </div>
                  <div className="mt-3 flex flex-wrap justify-end gap-2">
                    {subscription.status !== "CANCELLED" && subscription.status !== "EXPIRED" ? (
                      <form action={cancelStudentSubscription}>
                        <input type="hidden" name="studentId" value={student.id} />
                        <input type="hidden" name="subscriptionId" value={subscription.id} />
                        <ConfirmSubmitButton
                          title="Retirer cette classe ?"
                          message="La classe sera retiree des inscriptions actives de l'etudiant, mais l'historique de paiement et de presence reste conserve."
                          confirmLabel="Retirer"
                          className="flex min-h-10 items-center gap-2 rounded-md border border-red-200 bg-red-50 px-3 text-sm font-semibold text-red-700 hover:bg-red-100"
                        >
                          <Trash2 className="size-4" />
                          Retirer de cette classe
                        </ConfirmSubmitButton>
                      </form>
                    ) : null}
                  </div>
                  <div className="mt-3 rounded-md border border-[var(--line)]">
                    <div className="border-b border-[var(--line)] bg-slate-50 px-3 py-2 text-xs font-semibold uppercase tracking-wide text-[var(--muted)]">
                      Dates des seances de cet abonnement
                    </div>
                    <div className="grid grid-cols-2 gap-2 p-3 max-md:grid-cols-1">
                      {subscription.attendances.map((attendance, attendanceIndex) => {
                        const badge = attendanceBadge(attendance.status);

                        return (
                          <div
                            key={attendance.id}
                            className="flex items-center justify-between gap-3 rounded-md border border-slate-100 px-3 py-2 text-sm"
                          >
                            <span className="font-mono">
                              #{subscription.attendances.length - attendanceIndex} - {formatDate(attendance.sessionDate ?? attendance.attendedAt)}
                            </span>
                            <span className={`inline-flex items-center gap-1 rounded-full border px-2 py-1 text-xs font-semibold ${badge.className}`}>
                              {badge.icon}
                              {badge.label}
                            </span>
                            <span className="text-right text-xs text-[var(--muted)]">
                              {attendance.notes ?? "Aucune note"}
                            </span>
                          </div>
                        );
                      })}
                      {subscription.attendances.length === 0 ? (
                        <p className="text-sm text-[var(--muted)]">
                          Aucune seance datee pour cet abonnement.
                        </p>
                      ) : null}
                    </div>
                  </div>
                </div>
                );
              })}
            </div>
          </div>

          <div className="rounded-lg border border-[var(--line)] bg-white shadow-sm">
            <div className="border-b border-[var(--line)] px-4 py-3">
              <h2 className="font-semibold">Historique recent des seances</h2>
            </div>
            <div className="divide-y divide-[var(--line)]">
              {student.attendances.map((attendance) => {
                const badge = attendanceBadge(attendance.status);

                return (
                  <div key={attendance.id} className="flex items-center justify-between gap-3 px-5 py-3 text-sm">
                    <span>{formatDate(attendance.sessionDate ?? attendance.attendedAt)}</span>
                    <span className={`inline-flex items-center gap-1 rounded-full border px-2 py-1 text-xs font-semibold ${badge.className}`}>
                      {badge.icon}
                      {badge.label}
                    </span>
                    <span className="text-[var(--muted)]">{attendance.notes ?? "Aucune note"}</span>
                  </div>
                );
              })}
              {student.attendances.length === 0 ? (
                <p className="px-5 py-4 text-sm text-[var(--muted)]">Aucune seance enregistree.</p>
              ) : null}
            </div>
          </div>
        </section>

        <aside className="space-y-4">
          <form action={renewSubscription} className="rounded-lg border border-[var(--line)] bg-white p-4 shadow-sm">
            <div className="mb-4 flex items-center gap-2">
              <RefreshCcw className="size-5 text-[var(--brand-blue)]" />
              <h2 className="font-semibold">Ajouter a une classe</h2>
            </div>
            <input type="hidden" name="studentId" value={student.id} />
            <label className="text-sm font-medium">Classe</label>
            <select
              name="classId"
              defaultValue={subscribableClasses[0]?.id ?? ""}
              className="mt-1 h-11 w-full rounded-md border border-[var(--line)] bg-white px-3 text-sm"
            >
              {subscribableClasses.map((classItem) => (
                <option key={classItem.id} value={classItem.id}>
                  {classItem.module.name} - {classItem.level.name} - Pr. {fullName(classItem.teacher)}
                </option>
              ))}
              {subscribableClasses.length === 0 ? (
                <option value="">Aucune nouvelle classe disponible pour ce niveau</option>
              ) : null}
            </select>
            <div className="mt-3 grid grid-cols-2 gap-3">
              <label className="text-sm font-medium">
                Date debut
                <input
                  type="date"
                  name="startDate"
                  defaultValue={new Date().toISOString().slice(0, 10)}
                  className="mt-1 h-11 w-full rounded-md border border-[var(--line)] px-3"
                />
              </label>
              <label className="text-sm font-medium">
                Mois
                <input
                  type="number"
                  name="durationMonths"
                  defaultValue="1"
                  min="1"
                  className="mt-1 h-11 w-full rounded-md border border-[var(--line)] px-3"
                />
              </label>
              <label className="text-sm font-medium">
                Seances
                <input
                  type="number"
                  name="totalSessions"
                  defaultValue="12"
                  min="1"
                  className="mt-1 h-11 w-full rounded-md border border-[var(--line)] px-3"
                />
              </label>
              <label className="text-sm font-medium">
                Montant DA
                <input
                  type="number"
                  name="amountPaid"
                  defaultValue="2500"
                  min="0"
                  className="mt-1 h-11 w-full rounded-md border border-[var(--line)] px-3"
                />
              </label>
            </div>
            <label className="mt-3 block text-sm font-medium">
              Paiement
              <select
                name="method"
                defaultValue={PaymentMethod.CASH}
                className="mt-1 h-11 w-full rounded-md border border-[var(--line)] bg-white px-3"
              >
                <option value={PaymentMethod.CASH}>Especes</option>
                <option value={PaymentMethod.TRANSFER}>Virement</option>
                <option value={PaymentMethod.CHECK}>Cheque</option>
              </select>
            </label>
            <p className="mt-3 rounded-md border border-blue-100 bg-blue-50 px-3 py-2 text-xs leading-5 text-[var(--brand-blue)]">
              Le montant saisi cree le paiement et le recu de cette nouvelle inscription. Une classe deja active pour cet etudiant ne peut pas etre ajoutee deux fois.
            </p>
            <button
              disabled={!student.isActive || subscribableClasses.length === 0}
              className="mt-4 h-11 w-full rounded-md bg-[var(--brand-gold)] font-semibold text-[var(--brand-navy)] disabled:bg-slate-300"
            >
              Ajouter / renouveler
            </button>
          </form>

          <div className="rounded-lg border border-[var(--line)] bg-white p-4 shadow-sm">
            <h2 className="font-semibold">Paiements</h2>
            <div className="mt-3 space-y-3">
              {student.payments.map((payment) => (
                <div key={payment.id} className="flex items-center justify-between text-sm">
                  <span>{formatDate(payment.paidAt)}</span>
                  <span className="font-mono font-semibold">{formatDa(payment.amount)}</span>
                </div>
              ))}
            </div>
          </div>
        </aside>
      </div>
    </main>
  );
}
