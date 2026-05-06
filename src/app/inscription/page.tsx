import { submitOnlineRegistration } from "@/app/inscription/actions";
import { getPrisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export default async function PublicRegistrationPage() {
  const prisma = getPrisma();
  const [modules, levels] = await Promise.all([
    prisma.module.findMany({
      where: { isActive: true },
      orderBy: { name: "asc" },
    }),
    prisma.level.findMany({
      where: { isActive: true },
      orderBy: [{ order: "asc" }, { name: "asc" }],
    }),
  ]);

  return (
    <main className="min-h-screen bg-[var(--background)] px-4 py-8 text-[var(--foreground)]">
      <section className="mx-auto max-w-2xl rounded-lg border border-[var(--line)] bg-white p-6 shadow-sm">
        <div className="mb-6 flex items-center gap-3">
          <div className="grid size-12 place-items-center rounded-lg bg-[var(--brand-gold)] text-lg font-bold text-[var(--brand-navy)]">
            KA
          </div>
          <div>
            <h1 className="text-2xl font-semibold">Inscription Twenty Academy</h1>
            <p className="text-sm text-[var(--muted)]">
              Remplissez la demande. L&apos;administration vous contactera pour confirmer la classe.
            </p>
          </div>
        </div>

        <form action={submitOnlineRegistration} className="space-y-5">
          <div className="grid grid-cols-2 gap-4 max-sm:grid-cols-1">
            <label className="text-sm font-medium">
              Prenom eleve
              <input name="firstName" required className="mt-1 h-11 w-full rounded-md border border-[var(--line)] px-3" />
            </label>
            <label className="text-sm font-medium">
              Nom eleve
              <input name="lastName" required className="mt-1 h-11 w-full rounded-md border border-[var(--line)] px-3" />
            </label>
            <label className="text-sm font-medium">
              Date de naissance
              <input type="date" name="birthDate" required className="mt-1 h-11 w-full rounded-md border border-[var(--line)] px-3" />
            </label>
            <div className="md:col-span-2">
              <label className="block text-sm font-medium">
                Niveau scolaire
                <select
                  name="schoolLevel"
                  required
                  className="mt-1 h-11 w-full rounded-md border border-[var(--line)] bg-white px-3"
                >
                  <option value="">Choisir un niveau</option>
                  {levels.map((level) => (
                    <option key={level.id} value={level.name}>
                      {level.name}
                    </option>
                  ))}
                </select>
              </label>
            </div>
          </div>

          <fieldset>
            <legend className="text-sm font-semibold">Modules souhaites</legend>
            <div className="mt-2 grid grid-cols-2 gap-3 max-sm:grid-cols-1">
              {modules.map((module) => (
                <label key={module.id} className="flex items-center gap-3 rounded-md border border-[var(--line)] p-3 text-sm">
                  <input type="checkbox" name="modules" value={module.name} className="size-4" />
                  {module.name}
                </label>
              ))}
            </div>
          </fieldset>

          <div className="grid grid-cols-2 gap-4 max-sm:grid-cols-1">
            <label className="text-sm font-medium">
              Nom parent
              <input name="parentName" required className="mt-1 h-11 w-full rounded-md border border-[var(--line)] px-3" />
            </label>
            <label className="text-sm font-medium">
              Telephone parent
              <input name="parentPhone" required className="mt-1 h-11 w-full rounded-md border border-[var(--line)] px-3" />
            </label>
            <label className="text-sm font-medium md:col-span-2">
              Email optionnel
              <input type="email" name="parentEmail" className="mt-1 h-11 w-full rounded-md border border-[var(--line)] px-3" />
            </label>
          </div>

          <label className="block text-sm font-medium">
            Message optionnel
            <textarea name="message" rows={4} className="mt-1 w-full rounded-md border border-[var(--line)] p-3" />
          </label>

          <button className="h-12 w-full rounded-md bg-[var(--brand-gold)] font-semibold text-[var(--brand-navy)]">
            Envoyer ma demande
          </button>
        </form>
      </section>
    </main>
  );
}
