import { Archive, Trash2 } from "lucide-react";
import { archiveTeacher, createTeacher } from "@/app/(admin)/enseignants/actions";
import { ConfirmSubmitButton } from "@/components/confirm-submit-button";
import { fullName } from "@/lib/format";
import { getPrisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export default async function TeachersPage() {
  const prisma = getPrisma();
  const [teachers, archivedTeachers] = await Promise.all([
    prisma.teacher.findMany({
      where: { isActive: true },
      include: {
        classes: {
          where: { isActive: true },
          include: {
            module: true,
            level: true,
          },
        },
      },
      orderBy: [{ lastName: "asc" }, { firstName: "asc" }],
    }),
    prisma.teacher.findMany({
      where: { isActive: false },
      include: {
        classes: {
          include: {
            module: true,
            level: true,
          },
        },
      },
      orderBy: [{ updatedAt: "desc" }],
      take: 8,
    }),
  ]);

  return (
    <main>
      <header className="border-b border-[var(--line)] bg-white px-5 py-4 max-sm:px-4">
        <p className="text-xs font-semibold uppercase tracking-wide text-[var(--brand-blue)]">
          Enseignants
        </p>
        <h1 className="text-xl font-semibold">Gestion des enseignants</h1>
      </header>

      <div className="grid grid-cols-[1fr_360px] gap-5 px-5 py-4 max-xl:grid-cols-1 max-sm:px-4">
        <section className="rounded-lg border border-[var(--line)] bg-white shadow-sm">
          <div className="border-b border-[var(--line)] px-5 py-4">
            <h2 className="font-semibold">Liste des enseignants</h2>
          </div>
          <div className="divide-y divide-[var(--line)]">
            {teachers.map((teacher) => (
              <article key={teacher.id} className="px-5 py-4">
                <div className="flex items-start justify-between gap-4 max-md:flex-col">
                  <div>
                    <h3 className="font-semibold">{fullName(teacher)}</h3>
                    <p className="text-sm text-[var(--muted)]">
                      {teacher.phone ?? "Telephone non renseigne"} {teacher.email ? `- ${teacher.email}` : ""}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-semibold">
                      {teacher.classes.length} classes
                    </span>
                    <form action={archiveTeacher}>
                      <input type="hidden" name="teacherId" value={teacher.id} />
                      <ConfirmSubmitButton
                        title="Supprimer cet enseignant ?"
                        message="L'enseignant sera archive et ses classes/plannings actifs seront desactives. L'historique reste conserve."
                        confirmLabel="Supprimer"
                        className="grid size-9 place-items-center rounded-md border border-red-200 bg-red-50 text-red-700 hover:bg-red-100"
                      >
                        <Trash2 className="size-4" />
                      </ConfirmSubmitButton>
                    </form>
                  </div>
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
            {teachers.length === 0 ? (
              <p className="px-5 py-8 text-center text-sm text-[var(--muted)]">
                Aucun enseignant actif pour le moment.
              </p>
            ) : null}
          </div>
        </section>

        <aside className="space-y-5">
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

          <section className="rounded-lg border border-[var(--line)] bg-white p-5 shadow-sm">
            <div className="flex items-center gap-2">
              <Archive className="size-4 text-[var(--muted)]" />
              <h2 className="font-semibold">Archives recentes</h2>
            </div>
            <div className="mt-4 space-y-2">
              {archivedTeachers.map((teacher) => (
                <div key={teacher.id} className="rounded-md bg-slate-50 px-3 py-2">
                  <p className="text-sm font-semibold">{fullName(teacher)}</p>
                  <p className="text-xs text-[var(--muted)]">
                    {teacher.classes.length} anciennes classes conservees
                  </p>
                </div>
              ))}
              {archivedTeachers.length === 0 ? (
                <p className="text-sm text-[var(--muted)]">Aucun enseignant archive.</p>
              ) : null}
            </div>
          </section>
        </aside>
      </div>
    </main>
  );
}
