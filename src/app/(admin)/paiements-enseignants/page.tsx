import { PaymentMethod, SubscriptionStatus } from "@/generated/prisma/client";
import {
  generateTeacherPayroll,
  recordTeacherPayment,
  updatePayrollLine,
} from "@/app/(admin)/paiements-enseignants/actions";
import { formatDa, formatDate, fullName } from "@/lib/format";
import { getPrisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

type PayrollPageProps = {
  searchParams?: Promise<{ month?: string; year?: string }>;
};

function statusStyle(status: string) {
  if (status === "PAID") return "border-emerald-200 bg-emerald-50 text-emerald-700";
  if (status === "PARTIAL") return "border-amber-200 bg-amber-50 text-amber-700";
  return "border-slate-200 bg-slate-50 text-slate-700";
}

export default async function TeacherPaymentsPage({ searchParams }: PayrollPageProps) {
  const params = (await searchParams) ?? {};
  const now = new Date();
  const year = Number(params.year ?? now.getFullYear());
  const month = Number(params.month ?? now.getMonth() + 1);
  const monthStart = new Date(year, month - 1, 1);
  const monthEnd = new Date(year, month, 0, 23, 59, 59);
  const todayInputValue = new Date().toISOString().slice(0, 10);
  const prisma = getPrisma();

  const periods = await prisma.teacherPayrollPeriod.findMany({
    where: { year, month },
    include: {
      teacher: true,
      lines: {
        include: {
          class: {
            include: {
              module: true,
              level: true,
              subscriptions: {
                where: {
                  startDate: { lte: monthEnd },
                  expirationDate: { gte: monthStart },
                  status: { in: [SubscriptionStatus.ACTIVE, SubscriptionStatus.EXPIRES_SOON] },
                },
                include: {
                  student: {
                    select: {
                      firstName: true,
                      lastName: true,
                    },
                  },
                },
                orderBy: { createdAt: "asc" },
              },
            },
          },
        },
      },
      payments: { orderBy: { paidAt: "desc" } },
    },
    orderBy: [{ teacher: { lastName: "asc" } }, { teacher: { firstName: "asc" } }],
  });

  const totalDue = periods.reduce((sum, period) => sum + Number(period.grossDue), 0);
  const totalPaid = periods.reduce((sum, period) => sum + Number(period.amountPaid), 0);
  const totalRemaining = totalDue - totalPaid;

  return (
    <main>
      <header className="border-b border-[var(--line)] bg-white px-7 py-5 max-sm:px-4">
        <p className="text-xs font-semibold uppercase tracking-wide text-[var(--brand-blue)]">
          Paiements enseignants
        </p>
        <h1 className="text-xl font-semibold">Calcul mensuel</h1>
        <p className="mt-1 text-sm text-[var(--muted)]">
          Detail par classe, correction manuelle des lignes et suivi des paiements pour eviter les erreurs.
        </p>
      </header>

      <section className="space-y-5 px-7 py-6 max-sm:px-4">
        <div className="rounded-lg border border-[var(--line)] bg-white p-5 shadow-sm">
          <form className="flex flex-wrap items-end gap-3" action={generateTeacherPayroll}>
            <label className="text-sm font-medium">
              Mois
              <input type="number" name="month" defaultValue={month} min="1" max="12" className="mt-1 h-11 w-28 rounded-md border border-[var(--line)] px-3" />
            </label>
            <label className="text-sm font-medium">
              Annee
              <input type="number" name="year" defaultValue={year} className="mt-1 h-11 w-32 rounded-md border border-[var(--line)] px-3" />
            </label>
            <button className="h-11 rounded-md bg-[var(--brand-gold)] px-4 font-semibold text-[var(--brand-navy)]">
              Generer / recalculer
            </button>
            <label className="flex h-11 items-center gap-2 rounded-md border border-[var(--line)] px-3 text-sm font-medium">
              <input type="checkbox" name="forceRecalculate" className="size-4" />
              Forcer periodes verrouillees
            </label>
            <a
              href={`/paiements-enseignants?month=${month}&year=${year}`}
              className="h-11 rounded-md border border-[var(--line)] px-4 py-3 text-sm font-semibold"
            >
              Recharger ce mois
            </a>
          </form>
        </div>

        <div className="grid grid-cols-3 gap-4 max-md:grid-cols-1">
          <div className="rounded-lg border border-[var(--line)] bg-white p-5 shadow-sm">
            <p className="text-sm text-[var(--muted)]">Total du</p>
            <p className="mt-2 font-mono text-2xl font-semibold">{formatDa(totalDue)}</p>
          </div>
          <div className="rounded-lg border border-[var(--line)] bg-white p-5 shadow-sm">
            <p className="text-sm text-[var(--muted)]">Deja paye</p>
            <p className="mt-2 font-mono text-2xl font-semibold">{formatDa(totalPaid)}</p>
          </div>
          <div className="rounded-lg border border-[var(--line)] bg-white p-5 shadow-sm">
            <p className="text-sm text-[var(--muted)]">Reste</p>
            <p className="mt-2 font-mono text-2xl font-semibold">{formatDa(totalRemaining)}</p>
          </div>
          <div className="rounded-lg border border-[var(--line)] bg-white p-5 shadow-sm md:col-span-3">
            <p className="text-sm text-[var(--muted)]">Controle rapide</p>
            <p className="mt-2 text-sm">
              {periods.length} enseignants calcules, {periods.filter((period) => period.lockedAt).length} periodes verrouillees,
              {" "}
              {periods.reduce((sum, period) => sum + period.lines.length, 0)} lignes de classe.
            </p>
          </div>
        </div>

        <div className="space-y-4">
          {periods.map((period) => {
            const remaining = Number(period.grossDue) - Number(period.amountPaid);

            return (
              <article key={period.id} className="rounded-lg border border-[var(--line)] bg-white shadow-sm">
                <div className="flex items-start justify-between gap-4 border-b border-[var(--line)] px-5 py-4 max-md:flex-col">
                  <div>
                    <h2 className="text-lg font-semibold">Pr. {fullName(period.teacher)}</h2>
                    <p className="text-sm text-[var(--muted)]">
                      {period.lines.length} classes - {period.month}/{period.year}
                    </p>
                    {period.lockedAt ? (
                      <p className="mt-1 text-xs font-semibold text-emerald-700">
                        Verrouille le {formatDate(period.lockedAt)}. Recalcul auto ignore sauf si force.
                      </p>
                    ) : null}
                  </div>
                  <div className="text-right max-md:text-left">
                    <p className="font-mono text-lg font-semibold">{formatDa(period.grossDue)}</p>
                    <span className={`rounded-md border px-2.5 py-1 text-xs font-semibold ${statusStyle(period.status)}`}>
                      {period.status}
                    </span>
                    <p className="mt-2 text-sm text-[var(--muted)]">
                      Paye {formatDa(period.amountPaid)} / reste {formatDa(Math.max(0, remaining))}
                    </p>
                  </div>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full min-w-[1100px] text-sm">
                    <thead className="bg-slate-50 text-left text-xs uppercase tracking-wide text-[var(--muted)]">
                      <tr>
                        <th className="px-5 py-3">Classe</th>
                        <th className="px-5 py-3">Eleves retenus</th>
                        <th className="px-5 py-3">Eleves actuels</th>
                        <th className="px-5 py-3">Tarif</th>
                        <th className="px-5 py-3">Sous-total</th>
                        <th className="px-5 py-3">Correction</th>
                      </tr>
                    </thead>
                    <tbody>
                      {period.lines.map((line) => {
                        const liveStudents = line.class.subscriptions.map((subscription) =>
                          fullName(subscription.student),
                        );

                        return (
                        <tr key={line.id} className="border-t border-[var(--line)] align-top">
                          <td className="px-5 py-3">
                            {line.class.module.name} - {line.class.level.name}
                          </td>
                          <td className="px-5 py-3 font-mono">{line.activeStudents}</td>
                          <td className="px-5 py-3">
                            <p className="font-mono">{line.class.subscriptions.length}</p>
                            <p className="mt-1 max-w-[260px] text-xs text-[var(--muted)]">
                              {liveStudents.length > 0
                                ? liveStudents.slice(0, 6).join(", ")
                                : "Aucun eleve actif detecte"}
                              {liveStudents.length > 6 ? ` +${liveStudents.length - 6}` : ""}
                            </p>
                          </td>
                          <td className="px-5 py-3 font-mono">{formatDa(line.ratePerStudent)}</td>
                          <td className="px-5 py-3 font-mono">{formatDa(line.subtotal)}</td>
                          <td className="px-5 py-3">
                            <form action={updatePayrollLine} className="flex flex-wrap items-end gap-2">
                              <input type="hidden" name="lineId" value={line.id} />
                              <input type="hidden" name="payrollPeriodId" value={period.id} />
                              <label className="text-xs font-medium">
                                Eleves
                                <input
                                  type="number"
                                  name="activeStudents"
                                  min="0"
                                  defaultValue={line.activeStudents}
                                  className="mt-1 h-9 w-20 rounded-md border border-[var(--line)] px-2"
                                />
                              </label>
                              <label className="text-xs font-medium">
                                Tarif
                                <input
                                  type="number"
                                  name="ratePerStudent"
                                  min="0"
                                  defaultValue={Number(line.ratePerStudent)}
                                  className="mt-1 h-9 w-24 rounded-md border border-[var(--line)] px-2"
                                />
                              </label>
                              <button className="h-9 rounded-md border border-[var(--line)] px-3 text-xs font-semibold">
                                Corriger
                              </button>
                            </form>
                          </td>
                        </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>

                <form action={recordTeacherPayment} className="flex flex-wrap items-end gap-3 border-t border-[var(--line)] px-5 py-4">
                  <input type="hidden" name="payrollPeriodId" value={period.id} />
                  <input type="hidden" name="teacherId" value={period.teacherId} />
                  <label className="text-sm font-medium">
                    Montant paye
                    <input
                      type="number"
                      name="amount"
                      min="1"
                      max={remaining > 0 ? remaining : undefined}
                      defaultValue={remaining > 0 ? remaining : 0}
                      className="mt-1 h-11 w-40 rounded-md border border-[var(--line)] px-3"
                    />
                  </label>
                  <label className="text-sm font-medium">
                    Date paiement
                    <input
                      type="date"
                      name="paidAt"
                      defaultValue={todayInputValue}
                      className="mt-1 h-11 w-40 rounded-md border border-[var(--line)] px-3"
                    />
                  </label>
                  <label className="text-sm font-medium">
                    Methode
                    <select name="method" defaultValue={PaymentMethod.CASH} className="mt-1 h-11 w-40 rounded-md border border-[var(--line)] bg-white px-3">
                      <option value={PaymentMethod.CASH}>Especes</option>
                      <option value={PaymentMethod.TRANSFER}>Virement</option>
                      <option value={PaymentMethod.CHECK}>Cheque</option>
                    </select>
                  </label>
                  <label className="text-sm font-medium">
                    Note
                    <input
                      name="notes"
                      placeholder="Reference, observation..."
                      className="mt-1 h-11 w-56 rounded-md border border-[var(--line)] px-3"
                    />
                  </label>
                  <button
                    disabled={remaining <= 0}
                    className="h-11 rounded-md bg-[var(--brand-green)] px-4 font-semibold text-white disabled:bg-slate-300"
                  >
                    Enregistrer paiement
                  </button>
                  <p className="text-sm text-[var(--muted)]">
                    Reste: <span className="font-mono font-semibold">{formatDa(Math.max(0, remaining))}</span>
                  </p>
                </form>
                {period.payments.length > 0 ? (
                  <div className="border-t border-[var(--line)] px-5 py-4">
                    <h3 className="text-sm font-semibold">Historique paiements</h3>
                    <div className="mt-3 grid grid-cols-3 gap-2 max-lg:grid-cols-1">
                      {period.payments.map((payment) => (
                        <div key={payment.id} className="rounded-md bg-slate-50 p-3 text-sm">
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-mono">{formatDate(payment.paidAt)}</span>
                            <span className="font-mono font-semibold">{formatDa(payment.amount)}</span>
                          </div>
                          <p className="mt-1 text-xs text-[var(--muted)]">
                            {payment.method} {payment.notes ? `- ${payment.notes}` : ""}
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>
                ) : null}
              </article>
            );
          })}
          {periods.length === 0 ? (
            <div className="rounded-lg border border-dashed border-[var(--line)] bg-white p-8 text-center text-sm text-[var(--muted)]">
              Aucun calcul pour ce mois. Cliquez sur &quot;Generer / recalculer&quot;.
            </div>
          ) : null}
        </div>
      </section>
    </main>
  );
}
