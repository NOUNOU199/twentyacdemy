import { createTeacher } from "@/app/(admin)/enseignants/actions";
import { fullName } from "@/lib/format";
import { getPrisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export default async function TeachersPage() {
  const prisma = getPrisma();
  const teachers = await prisma.teacher.findMany({
    include: {
      classes: {
        include: {
          module: true,
          level: true,
        },
      },
    },
    orderBy: [{ lastName: "asc" }, { firstName: "asc" }],
  });

  return (
    <main>
      <header className="border-b border-[var(--line)] bg-white px-7 py-5 max-sm:px-4">
        <p className="text-xs font-semibold uppercase tracking-wide text-[var(--brand-blue)]">
          Enseignants
        </p>
        <h1 className="text-xl font-semibold">Gestion des enseignants</h1>
      </header>

      <div className="grid grid-cols-[1fr_360px] gap-5 px-7 py-6 max-xl:grid-cols-1 max-sm:px-4">
        <section className="rounded-lg border border-[var(--line)] bg-white shadow-sm">
          <div className="border-b border-[var(--line)] px-5 py-4">
            <h2 className="font-semibold">Liste des enseignants</h2>
          </div>
          <div className="divide-y divide-[var(--line)]">
            {teachers.map((teacher) => (
              <article key={teacher.id} className="px-5 py-4">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <h3 className="font-semibold">{fullName(teacher)}</h3>
                    <p className="text-sm text-[var(--muted)]">
                      {teacher.phone ?? "Telephone non renseigne"} {teacher.email ? `- ${teacher.email}` : ""}
                    </p>
                  </div>
                  <span className="rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-semibold">
                    {teacher.classes.length} classes
                  </span>
                </div>
                <div className="mt-3 flex flex-wrap gap-2">
                  {teacher.classes.map((classItem) => (
                    <span key={classItem.id} className="rounded-md bg-slate-50 px-2.5 py-1 text-xs">
                      {classItem.module.name} - {classItem.level.name}
                    </span>
                  ))}
                </div>
              </article>
            ))}
          </div>
        </section>

        <form action={createTeacher} className="rounded-lg border border-[var(--line)] bg-white p-5 shadow-sm">
          <h2 className="font-semibold">Ajouter enseignant</h2>
          <label className="mt-4 block text-sm font-medium">
            Prenom
            <input name="firstName" required className="mt-1 h-11 w-full rounded-md border border-[var(--line)] px-3" />
          </label>
          <label className="mt-3 block text-sm font-medium">
            Nom
            <input name="lastName" required className="mt-1 h-11 w-full rounded-md border border-[var(--line)] px-3" />
          </label>
          <label className="mt-3 block text-sm font-medium">
            Telephone
            <input name="phone" className="mt-1 h-11 w-full rounded-md border border-[var(--line)] px-3" />
          </label>
          <label className="mt-3 block text-sm font-medium">
            Email
            <input type="email" name="email" className="mt-1 h-11 w-full rounded-md border border-[var(--line)] px-3" />
          </label>
          <button className="mt-4 h-11 w-full rounded-md bg-[var(--brand-gold)] font-semibold text-[var(--brand-navy)]">
            Creer enseignant
          </button>
        </form>
      </div>
    </main>
  );
}
