import { PaymentMethod } from "@/generated/prisma/client";
import { createStudentWithSubscription } from "@/app/(admin)/etudiants/actions";
import { fullName } from "@/lib/format";
import { getPrisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export default async function NewStudentPage() {
  const prisma = getPrisma();
  const [classes, levels] = await Promise.all([
    prisma.class.findMany({
      where: {
        isActive: true,
        module: { isActive: true },
        level: { isActive: true },
        teacher: { isActive: true },
      },
      include: {
        module: true,
        level: true,
        teacher: true,
      },
      orderBy: [{ module: { name: "asc" } }, { level: { order: "asc" } }],
    }),
    prisma.level.findMany({
      where: { isActive: true },
      orderBy: [{ order: "asc" }, { name: "asc" }],
    }),
  ]);

  return (
    <main>
      <header className="border-b border-[var(--line)] bg-white px-7 py-5 max-sm:px-4">
        <p className="text-xs font-semibold uppercase tracking-wide text-[var(--brand-blue)]">
          Inscription sur place
        </p>
        <h1 className="text-xl font-semibold">Nouvel etudiant</h1>
        <p className="mt-1 text-sm text-[var(--muted)]">
          Creation de l&apos;etudiant, de son abonnement, du paiement et du premier recu.
        </p>
      </header>

      <form action={createStudentWithSubscription} className="grid grid-cols-[1fr_360px] gap-5 px-7 py-6 max-xl:grid-cols-1 max-sm:px-4">
        <section className="space-y-5">
          <div className="rounded-lg border border-[var(--line)] bg-white p-5 shadow-sm">
            <h2 className="font-semibold">Informations eleve</h2>
            <div className="mt-4 grid grid-cols-2 gap-4 max-md:grid-cols-1">
              <label className="text-sm font-medium">
                Prenom
                <input name="firstName" required className="mt-1 h-11 w-full rounded-md border border-[var(--line)] px-3" />
              </label>
              <label className="text-sm font-medium">
                Nom
                <input name="lastName" required className="mt-1 h-11 w-full rounded-md border border-[var(--line)] px-3" />
              </label>
              <label className="text-sm font-medium">
                Date de naissance
                <input type="date" name="birthDate" required className="mt-1 h-11 w-full rounded-md border border-[var(--line)] px-3" />
              </label>
              <label className="text-sm font-medium md:col-span-2">
                Niveau scolaire
                <select
                  name="schoolLevel"
                  required
                  className="mt-1 h-11 w-full rounded-md border border-[var(--line)] bg-white px-3"
                >
                  <option value="">Choisir un niveau existant</option>
                  {levels.map((level) => (
                    <option key={level.id} value={level.name}>
                      {level.name}
                    </option>
                  ))}
                </select>
              </label>
            </div>
          </div>

          <div className="rounded-lg border border-[var(--line)] bg-white p-5 shadow-sm">
            <h2 className="font-semibold">Informations parent</h2>
            <div className="mt-4 grid grid-cols-2 gap-4 max-md:grid-cols-1">
              <label className="text-sm font-medium">
                Nom parent
                <input name="parentName" required className="mt-1 h-11 w-full rounded-md border border-[var(--line)] px-3" />
              </label>
              <label className="text-sm font-medium">
                Telephone parent
                <input name="parentPhone" required className="mt-1 h-11 w-full rounded-md border border-[var(--line)] px-3" />
              </label>
              <label className="text-sm font-medium md:col-span-2">
                Email parent optionnel
                <input type="email" name="parentEmail" className="mt-1 h-11 w-full rounded-md border border-[var(--line)] px-3" />
              </label>
            </div>
          </div>
        </section>

        <aside className="rounded-lg border border-[var(--line)] bg-white p-5 shadow-sm">
          <h2 className="font-semibold">Classe et paiement</h2>
          <label className="mt-4 block text-sm font-medium">
            Classe
            <select name="classId" required className="mt-1 h-11 w-full rounded-md border border-[var(--line)] bg-white px-3 text-sm">
              {classes.map((classItem) => (
                <option key={classItem.id} value={classItem.id}>
                  {classItem.module.name} - {classItem.level.name} - Pr. {fullName(classItem.teacher)}
                </option>
              ))}
            </select>
          </label>
          <div className="mt-4 grid grid-cols-2 gap-3">
            <label className="text-sm font-medium">
              Date debut
              <input
                type="date"
                name="startDate"
                required
                defaultValue={new Date().toISOString().slice(0, 10)}
                className="mt-1 h-11 w-full rounded-md border border-[var(--line)] px-3"
              />
            </label>
            <label className="text-sm font-medium">
              Date paiement
              <input
                type="date"
                name="paidAt"
                required
                defaultValue={new Date().toISOString().slice(0, 10)}
                className="mt-1 h-11 w-full rounded-md border border-[var(--line)] px-3"
              />
            </label>
            <label className="text-sm font-medium">
              Duree mois
              <input type="number" name="durationMonths" required min="1" defaultValue="1" className="mt-1 h-11 w-full rounded-md border border-[var(--line)] px-3" />
            </label>
            <label className="text-sm font-medium">
              Seances
              <input type="number" name="totalSessions" required min="1" defaultValue="12" className="mt-1 h-11 w-full rounded-md border border-[var(--line)] px-3" />
            </label>
            <label className="text-sm font-medium">
              Montant DA
              <input type="number" name="amountPaid" required min="0" defaultValue="2500" className="mt-1 h-11 w-full rounded-md border border-[var(--line)] px-3" />
            </label>
          </div>
          <p className="mt-3 rounded-md border border-blue-100 bg-blue-50 px-3 py-2 text-xs leading-5 text-[var(--brand-blue)]">
            Une classe = un paiement. Un mois apres la date paiement, l&apos;abonnement expire automatiquement et les seances restantes passent a zero.
          </p>
          <label className="mt-4 block text-sm font-medium">
            Mode de paiement
            <select name="method" defaultValue={PaymentMethod.CASH} className="mt-1 h-11 w-full rounded-md border border-[var(--line)] bg-white px-3">
              <option value={PaymentMethod.CASH}>Especes</option>
              <option value={PaymentMethod.TRANSFER}>Virement</option>
              <option value={PaymentMethod.CHECK}>Cheque</option>
            </select>
          </label>
          <button className="mt-5 h-11 w-full rounded-md bg-[var(--brand-gold)] font-semibold text-[var(--brand-navy)]">
            Creer inscription
          </button>
        </aside>
      </form>
    </main>
  );
}
