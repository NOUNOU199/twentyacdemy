import Link from "next/link";
import { Calculator, CreditCard, History, RefreshCcw } from "lucide-react";
import { PaymentMethod, PayrollStatus, SubscriptionStatus } from "@/generated/prisma/client";
import {
  generateTeacherPayroll,
  recordTeacherPayment,
} from "@/app/(admin)/paiements-enseignants/actions";
import { formatDa, formatDate, fullName } from "@/lib/format";
import { getPrisma } from "@/lib/prisma";
import { expireOverdueSubscriptions } from "@/lib/subscriptions";

export const dynamic = "force-dynamic";

type PayrollPageProps = {
  searchParams?: Promise<{ teacherId?: string; month?: string; year?: string }>;
};

function getMonthRange(year: number, month: number) {
  return {
    monthStart: new Date(year, month - 1, 1),
    monthEnd: new Date(year, month, 0, 23, 59, 59),
  };
}

function monthLabel(year: number, month: number) {
  return new Intl.DateTimeFormat("fr-DZ", {
    month: "long",
    year: "numeric",
  }).format(new Date(year, month - 1, 1));
}

function payrollLabel(status: PayrollStatus) {
  if (status === PayrollStatus.PAID) return "Paye";
  if (status === PayrollStatus.PARTIAL) return "Partiel";
  return "A calculer";
}

function payrollTone(status: PayrollStatus) {
  if (status === PayrollStatus.PAID) return "border-emerald-200 bg-emerald-50 text-emerald-700";
  if (status === PayrollStatus.PARTIAL) return "border-amber-200 bg-amber-50 text-amber-700";
  return "border-slate-200 bg-slate-50 text-slate-700";
}

function paymentMethodLabel(method: PaymentMethod) {
  if (method === PaymentMethod.TRANSFER) return "Virement";
  if (method === PaymentMethod.CHECK) return "Cheque";
  return "Especes";
}

export default async function TeacherPaymentsPage({ searchParams }: PayrollPageProps) {
  const params = (await searchParams) ?? {};
  const now = new Date();
  const year = Number(params.year ?? now.getFullYear());
  const month = Number(params.month ?? now.getMonth() + 1);
  const todayInputValue = now.toISOString().slice(0, 10);
  const prisma = getPrisma();
  await expireOverdueSubscriptions(prisma);
  const { monthStart, monthEnd } = getMonthRange(year, month);

  const teachers = await prisma.teacher.findMany({
    where: { isActive: true },
    include: {
      _count: {
        select: {
          classes: {
            where: {
              isActive: true,
              module: { isActive: true },
              level: { isActive: true },
            },
          },
        },
      },
    },
    orderBy: [{ lastName: "asc" }, { firstName: "asc" }],
  });

  const selectedTeacherId = params.teacherId ?? teachers[0]?.id ?? "";

  const [selectedTeacher, selectedPeriod, previewClasses, periodHistory, paymentHistory] =
    selectedTeacherId
      ? await Promise.all([
          prisma.teacher.findUnique({
            where: { id: selectedTeacherId },
          }),
          prisma.teacherPayrollPeriod.findUnique({
            where: {
              teacherId_year_month: {
                teacherId: selectedTeacherId,
                year,
                month,
              },
            },
            include: {
              lines: {
                include: {
                  class: {
                    include: {
                      module: true,
                      level: true,
                      subscriptions: {
                        where: {
                          student: { isActive: true },
                          status: { not: SubscriptionStatus.CANCELLED },
                          startDate: { lte: monthEnd },
                          expirationDate: { gte: monthStart },
                        },
                        include: {
                          student: { select: { firstName: true, lastName: true } },
                        },
                        orderBy: { createdAt: "asc" },
                      },
                    },
                  },
                },
                orderBy: { class: { level: { order: "asc" } } },
              },
              payments: { orderBy: { paidAt: "desc" } },
            },
          }),
          prisma.class.findMany({
            where: {
              teacherId: selectedTeacherId,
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
                  startDate: { lte: monthEnd },
                  expirationDate: { gte: monthStart },
                },
                include: {
                  student: { select: { firstName: true, lastName: true } },
                },
                orderBy: { createdAt: "asc" },
              },
            },
            orderBy: [{ level: { order: "asc" } }, { module: { name: "asc" } }],
          }),
          prisma.teacherPayrollPeriod.findMany({
            where: { teacherId: selectedTeacherId },
            orderBy: [{ year: "desc" }, { month: "desc" }],
            include: { _count: { select: { lines: true, payments: true } } },
          }),
          prisma.teacherPayment.findMany({
            where: { teacherId: selectedTeacherId },
            orderBy: { paidAt: "desc" },
            take: 10,
            include: { payrollPeriod: true },
          }),
        ])
      : [null, null, [], [], []];

  const previewLines = previewClasses
    .map((classItem) => {
      const countedSubscriptions = classItem.subscriptions.filter(
        (subscription) => subscription.startDate <= monthStart,
      );
      const deferredSubscriptions = classItem.subscriptions.filter(
        (subscription) => subscription.startDate > monthStart,
      );
      const studentsCount = countedSubscriptions.length;
      const ratePerStudent = Number(classItem.teacherRatePerStudent);

      return {
        classId: classItem.id,
        title: `${classItem.module.name} - ${classItem.level.name}`,
        studentsCount,
        ratePerStudent,
        subtotal: studentsCount * ratePerStudent,
        students: countedSubscriptions.map((subscription) => fullName(subscription.student)),
        deferredStudents: deferredSubscriptions.map((subscription) => fullName(subscription.student)),
      };
    })
    .filter((line) => line.studentsCount > 0 || line.deferredStudents.length > 0);

  const persistedLines = selectedPeriod?.lines.map((line) => ({
    id: line.id,
    payrollPeriodId: selectedPeriod.id,
    title: `${line.class.module.name} - ${line.class.level.name}`,
    studentsCount: line.activeStudents,
    ratePerStudent: Number(line.ratePerStudent),
    subtotal: Number(line.subtotal),
    students: line.class.subscriptions
      .filter((subscription) => subscription.startDate <= monthStart)
      .map((subscription) => fullName(subscription.student)),
    deferredStudents: line.class.subscriptions
      .filter((subscription) => subscription.startDate > monthStart)
      .map((subscription) => fullName(subscription.student)),
  }));

  const calculationLines = persistedLines ?? previewLines;
  const grossDue = Number(selectedPeriod?.grossDue ?? previewLines.reduce((sum, line) => sum + line.subtotal, 0));
  const amountPaid = Number(selectedPeriod?.amountPaid ?? 0);
  const remaining = Math.max(0, grossDue - amountPaid);
  const status =
    selectedPeriod?.status ??
    (grossDue > 0 && amountPaid >= grossDue
      ? PayrollStatus.PAID
      : amountPaid > 0
        ? PayrollStatus.PARTIAL
        : PayrollStatus.DRAFT);

  return (
    <main>
      <header className="border-b border-[var(--line)] bg-white px-5 py-4 max-sm:px-4">
        <p className="text-xs font-semibold uppercase tracking-wide text-[var(--brand-blue)]">
          Paiements
        </p>
        <h1 className="text-xl font-semibold">Paiement enseignant</h1>
      </header>

      <section className="space-y-4 px-5 py-4 max-sm:px-4">
        <form className="grid grid-cols-[1fr_120px_140px_auto] gap-3 rounded-lg border border-[var(--line)] bg-white p-4 shadow-sm max-lg:grid-cols-1">
          <label className="text-sm font-medium">
            Enseignant
            <select
              name="teacherId"
              defaultValue={selectedTeacherId}
              className="mt-1 h-11 w-full rounded-md border border-[var(--line)] bg-white px-3"
            >
              {teachers.map((teacher) => (
                <option key={teacher.id} value={teacher.id}>
                  {fullName(teacher)} - {teacher._count.classes} classes
                </option>
              ))}
            </select>
          </label>
          <label className="text-sm font-medium">
            Mois
            <input
              type="number"
              name="month"
              min="1"
              max="12"
              defaultValue={month}
              className="mt-1 h-11 w-full rounded-md border border-[var(--line)] px-3"
            />
          </label>
          <label className="text-sm font-medium">
            Annee
            <input
              type="number"
              name="year"
              defaultValue={year}
              className="mt-1 h-11 w-full rounded-md border border-[var(--line)] px-3"
            />
          </label>
          <button className="mt-auto h-11 rounded-md bg-[var(--brand-navy)] px-5 text-sm font-semibold text-white">
            Afficher
          </button>
        </form>

        <section className="grid grid-cols-[1fr_320px] gap-4 max-xl:grid-cols-1">
          <div className="space-y-4">
            <div className="rounded-lg border border-[var(--line)] bg-white p-4 shadow-sm">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <p className="text-sm text-[var(--muted)]">{monthLabel(year, month)}</p>
                  <h2 className="mt-1 text-2xl font-semibold">
                    {selectedTeacher ? `Pr. ${fullName(selectedTeacher)}` : "Aucun enseignant"}
                  </h2>
                </div>
                <span className={`rounded-full border px-3 py-1 text-xs font-semibold ${payrollTone(status)}`}>
                  {payrollLabel(status)}
                </span>
              </div>
              <div className="mt-4 grid grid-cols-3 gap-3 max-md:grid-cols-1">
                <div className="rounded-md bg-slate-50 p-3">
                  <p className="text-sm text-[var(--muted)]">Montant trouve</p>
                  <p className="mt-1 font-mono text-2xl font-semibold">{formatDa(grossDue)}</p>
                </div>
                <div className="rounded-md bg-slate-50 p-3">
                  <p className="text-sm text-[var(--muted)]">Deja paye</p>
                  <p className="mt-1 font-mono text-2xl font-semibold">{formatDa(amountPaid)}</p>
                </div>
                <div className="rounded-md bg-slate-50 p-3">
                  <p className="text-sm text-[var(--muted)]">Reste</p>
                  <p className="mt-1 font-mono text-2xl font-semibold">{formatDa(remaining)}</p>
                </div>
              </div>
              <p className="mt-3 rounded-md border border-blue-100 bg-blue-50 px-3 py-2 text-xs leading-5 text-[var(--brand-blue)]">
                Calcul officiel: total a payer = somme des classes. Pour chaque classe:
                eleves comptabilises au debut du mois x tarif enseignant defini dans la classe.
                Les inscriptions ajoutees pendant ce mois sont affichees a part et seront comptabilisees dans le mois suivant.
              </p>
            </div>

            <div className="rounded-lg border border-[var(--line)] bg-white shadow-sm">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--line)] px-4 py-3">
                <div className="flex items-center gap-2">
                  <Calculator className="size-5 text-[var(--brand-blue)]" />
                  <h2 className="font-semibold">Calcul du montant a payer</h2>
                </div>
                <form action={generateTeacherPayroll}>
                  <input type="hidden" name="teacherId" value={selectedTeacherId} />
                  <input type="hidden" name="month" value={month} />
                  <input type="hidden" name="year" value={year} />
                  <button
                    disabled={!selectedTeacherId}
                    className="flex min-h-10 items-center gap-2 rounded-md bg-[var(--brand-gold)] px-3 text-sm font-semibold text-[var(--brand-navy)] disabled:bg-slate-300"
                  >
                    <RefreshCcw className="size-4" />
                    Calculer / actualiser
                  </button>
                </form>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full min-w-[760px] border-collapse text-sm">
                  <thead className="bg-slate-50 text-left text-xs uppercase tracking-wide text-[var(--muted)]">
                    <tr>
                      <th className="px-4 py-3">Classe</th>
                      <th className="px-4 py-3">Eleves comptabilises</th>
                      <th className="px-4 py-3">Tarif / eleve</th>
                      <th className="px-4 py-3">Sous-total</th>
                      <th className="px-4 py-3">Report mois prochain</th>
                    </tr>
                  </thead>
                  <tbody>
                    {calculationLines.map((line) => (
                      <tr key={"id" in line ? line.id : line.classId} className="border-t border-[var(--line)] align-top">
                        <td className="px-4 py-3">
                          <p className="font-semibold">{line.title}</p>
                          <p className="mt-1 max-w-md text-xs leading-5 text-[var(--muted)]">
                            {line.students.slice(0, 8).join(", ")}
                            {line.students.length > 8 ? ` +${line.students.length - 8}` : ""}
                          </p>
                        </td>
                        <td className="px-4 py-3 font-mono">{line.studentsCount}</td>
                        <td className="px-4 py-3 font-mono">{formatDa(line.ratePerStudent)}</td>
                        <td className="px-4 py-3 font-mono font-semibold">{formatDa(line.subtotal)}</td>
                        <td className="px-4 py-3">
                          {line.deferredStudents.length > 0 ? (
                            <p className="max-w-sm text-xs leading-5 text-amber-700">
                              {line.deferredStudents.length} eleve(s): {line.deferredStudents.slice(0, 5).join(", ")}
                              {line.deferredStudents.length > 5 ? ` +${line.deferredStudents.length - 5}` : ""}
                            </p>
                          ) : (
                            <span className="text-xs text-[var(--muted)]">Aucun report.</span>
                          )}
                        </td>
                      </tr>
                    ))}
                    {calculationLines.length === 0 ? (
                      <tr>
                        <td colSpan={5} className="px-4 py-10 text-center text-sm text-[var(--muted)]">
                          Aucun eleve inscrit pour ce mois.
                        </td>
                      </tr>
                    ) : null}
                  </tbody>
                  <tfoot>
                    <tr className="border-t border-[var(--line)] bg-slate-50">
                      <td className="px-4 py-3 font-semibold" colSpan={3}>
                        Somme des classes
                      </td>
                      <td className="px-4 py-3 font-mono font-semibold">{formatDa(grossDue)}</td>
                      <td />
                    </tr>
                  </tfoot>
                </table>
              </div>
            </div>
          </div>

          <aside className="space-y-4">
            <div className="rounded-lg border border-[var(--line)] bg-white p-4 shadow-sm">
              <div className="flex items-center gap-2">
                <CreditCard className="size-5 text-[var(--brand-green)]" />
                <h2 className="font-semibold">Payer cet enseignant</h2>
              </div>
              <form action={recordTeacherPayment} className="mt-4 space-y-3">
                <input type="hidden" name="payrollPeriodId" value={selectedPeriod?.id ?? ""} />
                <input type="hidden" name="teacherId" value={selectedTeacherId} />
                <label className="block text-sm font-medium">
                  Montant
                  <input
                    type="number"
                    name="amount"
                    min="1"
                    max={remaining > 0 ? remaining : undefined}
                    defaultValue={remaining > 0 ? remaining : 0}
                    disabled={!selectedPeriod || remaining <= 0}
                    className="mt-1 h-11 w-full rounded-md border border-[var(--line)] px-3 disabled:bg-slate-100"
                  />
                </label>
                <label className="block text-sm font-medium">
                  Date
                  <input
                    type="date"
                    name="paidAt"
                    defaultValue={todayInputValue}
                    disabled={!selectedPeriod}
                    className="mt-1 h-11 w-full rounded-md border border-[var(--line)] px-3 disabled:bg-slate-100"
                  />
                </label>
                <label className="block text-sm font-medium">
                  Methode
                  <select
                    name="method"
                    defaultValue={PaymentMethod.CASH}
                    disabled={!selectedPeriod}
                    className="mt-1 h-11 w-full rounded-md border border-[var(--line)] bg-white px-3 disabled:bg-slate-100"
                  >
                    <option value={PaymentMethod.CASH}>Especes</option>
                    <option value={PaymentMethod.TRANSFER}>Virement</option>
                    <option value={PaymentMethod.CHECK}>Cheque</option>
                  </select>
                </label>
                <label className="block text-sm font-medium">
                  Note
                  <input
                    name="notes"
                    placeholder="Reference ou observation"
                    disabled={!selectedPeriod}
                    className="mt-1 h-11 w-full rounded-md border border-[var(--line)] px-3 disabled:bg-slate-100"
                  />
                </label>
                <button
                  disabled={!selectedPeriod || remaining <= 0}
                  className="min-h-11 w-full rounded-md bg-[var(--brand-green)] text-sm font-semibold text-white disabled:bg-slate-300"
                >
                  Enregistrer paiement
                </button>
              </form>
            </div>

            <div className="rounded-lg border border-[var(--line)] bg-white p-4 shadow-sm">
              <div className="flex items-center gap-2">
                <History className="size-5 text-[var(--brand-blue)]" />
                <h2 className="font-semibold">Historique</h2>
              </div>
              <div className="mt-3 space-y-2">
                {periodHistory.map((period) => {
                  const href = `/paiements-enseignants?teacherId=${selectedTeacherId}&month=${period.month}&year=${period.year}`;
                  const active = period.month === month && period.year === year;

                  return (
                    <Link
                      key={period.id}
                      href={href}
                      prefetch={false}
                      className={`block rounded-md border px-3 py-2 text-sm ${
                        active ? "border-[var(--brand-blue)] bg-blue-50" : "border-[var(--line)] hover:bg-slate-50"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-3">
                        <span className="font-semibold">{monthLabel(period.year, period.month)}</span>
                        <span className={`rounded-full border px-2 py-0.5 text-xs font-semibold ${payrollTone(period.status)}`}>
                          {payrollLabel(period.status)}
                        </span>
                      </div>
                      <p className="mt-1 font-mono text-xs text-[var(--muted)]">
                        Du {formatDa(period.grossDue)} - paye {formatDa(period.amountPaid)}
                      </p>
                    </Link>
                  );
                })}
                {periodHistory.length === 0 ? (
                  <p className="text-sm text-[var(--muted)]">Aucun mois calcule.</p>
                ) : null}
              </div>
            </div>

            <div className="rounded-lg border border-[var(--line)] bg-white p-4 shadow-sm">
              <h2 className="font-semibold">Derniers paiements</h2>
              <div className="mt-3 space-y-2">
                {paymentHistory.map((payment) => (
                  <div key={payment.id} className="rounded-md bg-slate-50 px-3 py-2 text-sm">
                    <div className="flex items-center justify-between gap-3">
                      <span className="font-mono font-semibold">{formatDa(payment.amount)}</span>
                      <span className="text-xs text-[var(--muted)]">{formatDate(payment.paidAt)}</span>
                    </div>
                    <p className="mt-1 text-xs text-[var(--muted)]">
                      {monthLabel(payment.payrollPeriod.year, payment.payrollPeriod.month)} - {paymentMethodLabel(payment.method)}
                    </p>
                  </div>
                ))}
                {paymentHistory.length === 0 ? (
                  <p className="text-sm text-[var(--muted)]">Aucun paiement enregistre.</p>
                ) : null}
              </div>
            </div>
          </aside>
        </section>
      </section>
    </main>
  );
}
