import { PaymentMethod } from "@/generated/prisma/client";
import {
  refuseOnlineRegistration,
  validateOnlineRegistration,
} from "@/app/(admin)/inscriptions/actions";
import { formatDate, fullName } from "@/lib/format";
import { getPrisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

function getRequestedModules(value: unknown) {
  if (!Array.isArray(value)) return ["Non precise"];

  const modules = value
    .map((item) => {
      if (typeof item === "object" && item && "module" in item) {
        return String(item.module);
      }
      return String(item);
    })
    .filter(Boolean);

  return modules.length > 0 ? modules : ["Non precise"];
}

export default async function OnlineRegistrationsPage() {
  const prisma = getPrisma();
  const [registrations, classes] = await Promise.all([
    prisma.onlineRegistration.findMany({
      orderBy: [{ status: "asc" }, { createdAt: "desc" }],
    }),
    prisma.class.findMany({
      where: { isActive: true },
      include: { module: true, level: true, teacher: true },
      orderBy: [{ module: { name: "asc" } }, { level: { order: "asc" } }],
    }),
  ]);

  return (
    <main>
      <header className="border-b border-[var(--line)] bg-white px-7 py-5 max-sm:px-4">
        <p className="text-xs font-semibold uppercase tracking-wide text-[var(--brand-blue)]">
          Inscriptions en ligne
        </p>
        <h1 className="text-xl font-semibold">Demandes publiques</h1>
        <p className="mt-1 text-sm text-[var(--muted)]">
          Valider une demande cree automatiquement l&apos;etudiant, son abonnement, son paiement et son recu.
        </p>
      </header>

      <section className="space-y-4 px-7 py-6 max-sm:px-4">
        {registrations.map((registration) => {
          const requestedModules = getRequestedModules(registration.requestedModules);

          return (
          <article key={registration.id} className="rounded-lg border border-[var(--line)] bg-white shadow-sm">
            <div className="flex items-start justify-between gap-4 border-b border-[var(--line)] px-5 py-4 max-md:flex-col">
              <div className="w-full">
                <h2 className="text-lg font-semibold">
                  {registration.firstName} {registration.lastName}
                </h2>
                <div className="mt-3 grid grid-cols-4 gap-3 text-sm max-lg:grid-cols-2 max-sm:grid-cols-1">
                  <div className="rounded-md bg-slate-50 p-3">
                    <p className="text-xs uppercase tracking-wide text-[var(--muted)]">Niveau</p>
                    <p className="mt-1 font-semibold">{registration.schoolLevel}</p>
                  </div>
                  <div className="rounded-md bg-slate-50 p-3">
                    <p className="text-xs uppercase tracking-wide text-[var(--muted)]">Naissance</p>
                    <p className="mt-1 font-mono">{formatDate(registration.birthDate)}</p>
                  </div>
                  <div className="rounded-md bg-slate-50 p-3">
                    <p className="text-xs uppercase tracking-wide text-[var(--muted)]">Parent</p>
                    <p className="mt-1 font-semibold">{registration.parentName}</p>
                  </div>
                  <div className="rounded-md bg-slate-50 p-3">
                    <p className="text-xs uppercase tracking-wide text-[var(--muted)]">Telephone</p>
                    <p className="mt-1 font-mono">{registration.parentPhone}</p>
                  </div>
                  <div className="rounded-md bg-slate-50 p-3">
                    <p className="text-xs uppercase tracking-wide text-[var(--muted)]">Email</p>
                    <p className="mt-1 break-all">{registration.parentEmail ?? "Non renseigne"}</p>
                  </div>
                  <div className="rounded-md bg-slate-50 p-3">
                    <p className="text-xs uppercase tracking-wide text-[var(--muted)]">Demandee le</p>
                    <p className="mt-1 font-mono">{formatDate(registration.createdAt)}</p>
                  </div>
                  <div className="rounded-md bg-slate-50 p-3 lg:col-span-2">
                    <p className="text-xs uppercase tracking-wide text-[var(--muted)]">Modules demandes</p>
                    <div className="mt-2 flex flex-wrap gap-2">
                      {requestedModules.map((module) => (
                        <span
                          key={module}
                          className="rounded-full border border-blue-100 bg-blue-50 px-2.5 py-1 text-xs font-semibold text-[var(--brand-blue)]"
                        >
                          {module}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
                {registration.message ? (
                  <p className="mt-2 rounded-md bg-slate-50 p-3 text-sm text-[var(--muted)]">
                    {registration.message}
                  </p>
                ) : null}
              </div>
              <span className="rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-semibold">
                {registration.status}
              </span>
            </div>

            {registration.status === "EN_ATTENTE" ? (
              <div className="grid grid-cols-[1fr_280px] gap-4 p-5 max-xl:grid-cols-1">
                <form action={validateOnlineRegistration} className="grid grid-cols-4 gap-3 max-lg:grid-cols-2 max-sm:grid-cols-1">
                  <input type="hidden" name="registrationId" value={registration.id} />
                  <label className="text-sm font-medium lg:col-span-2">
                    Classe exacte
                    <select name="classId" className="mt-1 h-11 w-full rounded-md border border-[var(--line)] bg-white px-3 text-sm">
                      {classes.map((classItem) => (
                        <option key={classItem.id} value={classItem.id}>
                          {classItem.module.name} - {classItem.level.name} - Pr. {fullName(classItem.teacher)}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="text-sm font-medium">
                    Date debut
                    <input type="date" name="startDate" defaultValue={new Date().toISOString().slice(0, 10)} className="mt-1 h-11 w-full rounded-md border border-[var(--line)] px-3" />
                  </label>
                  <label className="text-sm font-medium">
                    Montant DA
                    <input type="number" name="amountPaid" defaultValue="2500" min="0" className="mt-1 h-11 w-full rounded-md border border-[var(--line)] px-3" />
                  </label>
                  <label className="text-sm font-medium">
                    Duree mois
                    <input type="number" name="durationMonths" defaultValue="1" min="1" className="mt-1 h-11 w-full rounded-md border border-[var(--line)] px-3" />
                  </label>
                  <label className="text-sm font-medium">
                    Seances
                    <input type="number" name="totalSessions" defaultValue="12" min="1" className="mt-1 h-11 w-full rounded-md border border-[var(--line)] px-3" />
                  </label>
                  <label className="text-sm font-medium">
                    Paiement
                    <select name="method" defaultValue={PaymentMethod.CASH} className="mt-1 h-11 w-full rounded-md border border-[var(--line)] bg-white px-3">
                      <option value={PaymentMethod.CASH}>Especes</option>
                      <option value={PaymentMethod.TRANSFER}>Virement</option>
                      <option value={PaymentMethod.CHECK}>Cheque</option>
                    </select>
                  </label>
                  <button className="self-end rounded-md bg-[var(--brand-green)] px-4 py-3 text-sm font-semibold text-white">
                    Valider
                  </button>
                </form>

                <form action={refuseOnlineRegistration} className="space-y-3">
                  <input type="hidden" name="registrationId" value={registration.id} />
                  <textarea
                    name="refusalNote"
                    rows={3}
                    placeholder="Note de refus optionnelle"
                    className="w-full rounded-md border border-[var(--line)] p-3 text-sm"
                  />
                  <button className="w-full rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm font-semibold text-red-700">
                    Refuser
                  </button>
                </form>
              </div>
            ) : null}
          </article>
          );
        })}
      </section>
    </main>
  );
}
