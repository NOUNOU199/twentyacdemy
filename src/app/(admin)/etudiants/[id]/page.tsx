import Link from "next/link";
import { notFound } from "next/navigation";
import { Check, FileText, RefreshCcw, X } from "lucide-react";
import { AttendanceStatus, PaymentMethod } from "@/generated/prisma/client";
import { recordAttendance, renewSubscription } from "@/app/(admin)/etudiants/actions";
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

  const [student, classes] = await Promise.all([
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
      where: { isActive: true },
      include: { module: true, level: true, teacher: true },
      orderBy: [{ module: { name: "asc" } }, { level: { order: "asc" } }],
    }),
  ]);

  if (!student) {
    notFound();
  }

  const activeSubscription = student.subscriptions.find(
    (subscription) => subscription.status !== "EXPIRED" && subscription.status !== "CANCELLED",
  );
  const todayInputValue = new Date().toISOString().slice(0, 10);

  return (
    <main>
      <header className="border-b border-[var(--line)] bg-white px-7 py-5 max-sm:px-4">
        <Link href="/etudiants" prefetch={false} className="text-sm font-medium text-[var(--brand-blue)]">
          Retour aux etudiants
        </Link>
        <div className="mt-3 flex items-start justify-between gap-4 max-md:flex-col">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-[var(--brand-blue)]">
              Fiche etudiant
            </p>
            <h1 className="text-2xl font-semibold">{fullName(student)}</h1>
            <p className="mt-1 text-sm text-[var(--muted)]">
              {student.schoolLevel} - parent: {student.parentName} - {student.parentPhone}
            </p>
          </div>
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
        </div>
      </header>

      <div className="grid grid-cols-[1fr_360px] gap-5 px-7 py-6 max-xl:grid-cols-1 max-sm:px-4">
        <section className="space-y-5">
          <div className="rounded-lg border border-[var(--line)] bg-white shadow-sm">
            <div className="border-b border-[var(--line)] px-5 py-4">
              <h2 className="font-semibold">Abonnements</h2>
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
                <div key={subscription.id} className="px-5 py-4">
                  <div className="flex items-start justify-between gap-4">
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
                  <div className="mt-4 grid grid-cols-4 gap-3 text-sm max-lg:grid-cols-2 max-md:grid-cols-1">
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
                    <form action={recordAttendance} className="rounded-md bg-slate-50 p-3">
                      <input type="hidden" name="studentId" value={student.id} />
                      <input type="hidden" name="subscriptionId" value={subscription.id} />
                      <label className="mb-2 block text-xs font-semibold text-[var(--muted)]">
                        Date seance
                        <input
                          type="date"
                          name="attendedAt"
                          defaultValue={todayInputValue}
                          className="mt-1 h-9 w-full rounded-md border border-[var(--line)] bg-white px-2 text-sm text-[var(--foreground)]"
                        />
                      </label>
                      <input
                        name="notes"
                        placeholder="Note optionnelle"
                        className="mb-2 h-9 w-full rounded-md border border-[var(--line)] bg-white px-2 text-sm"
                      />
                      <div className="grid grid-cols-2 gap-2">
                        <button
                          name="attendanceStatus"
                          value={AttendanceStatus.PRESENT}
                          disabled={subscription.remainingSessions <= 0}
                          className="flex min-h-10 w-full items-center justify-center gap-2 rounded-md bg-emerald-600 px-3 text-sm font-semibold text-white disabled:bg-slate-300"
                        >
                          <Check className="size-4" />
                          Present
                        </button>
                        <button
                          name="attendanceStatus"
                          value={AttendanceStatus.ABSENT}
                          disabled={subscription.remainingSessions <= 0}
                          className="flex min-h-10 w-full items-center justify-center gap-2 rounded-md bg-red-600 px-3 text-sm font-semibold text-white disabled:bg-slate-300"
                        >
                          <X className="size-4" />
                          Absent
                        </button>
                      </div>
                    </form>
                  </div>
                  <div className="mt-4 rounded-md border border-[var(--line)]">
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
                              #{subscription.attendances.length - attendanceIndex} - {formatDate(attendance.attendedAt)}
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
            <div className="border-b border-[var(--line)] px-5 py-4">
              <h2 className="font-semibold">Historique recent des seances</h2>
            </div>
            <div className="divide-y divide-[var(--line)]">
              {student.attendances.map((attendance) => {
                const badge = attendanceBadge(attendance.status);

                return (
                  <div key={attendance.id} className="flex items-center justify-between gap-3 px-5 py-3 text-sm">
                    <span>{formatDate(attendance.attendedAt)}</span>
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

        <aside className="space-y-5">
          <form action={renewSubscription} className="rounded-lg border border-[var(--line)] bg-white p-5 shadow-sm">
            <div className="mb-4 flex items-center gap-2">
              <RefreshCcw className="size-5 text-[var(--brand-blue)]" />
              <h2 className="font-semibold">Renouveler</h2>
            </div>
            <input type="hidden" name="studentId" value={student.id} />
            <label className="text-sm font-medium">Classe</label>
            <select
              name="classId"
              defaultValue={activeSubscription?.classId}
              className="mt-1 h-11 w-full rounded-md border border-[var(--line)] bg-white px-3 text-sm"
            >
              {classes.map((classItem) => (
                <option key={classItem.id} value={classItem.id}>
                  {classItem.module.name} - {classItem.level.name} - Pr. {fullName(classItem.teacher)}
                </option>
              ))}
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
            <button className="mt-4 h-11 w-full rounded-md bg-[var(--brand-gold)] font-semibold text-[var(--brand-navy)]">
              Creer renouvellement
            </button>
          </form>

          <div className="rounded-lg border border-[var(--line)] bg-white p-5 shadow-sm">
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
