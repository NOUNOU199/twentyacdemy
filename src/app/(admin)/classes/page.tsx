import {
  archiveClass,
  archiveLevel,
  archiveModule,
  createClass,
  createLevel,
  createModule,
  createStandardLevels,
} from "@/app/(admin)/classes/actions";
import { Trash2 } from "lucide-react";
import { ConfirmSubmitButton } from "@/components/confirm-submit-button";
import { LevelPicker } from "@/components/level-picker";
import { formatDa, fullName } from "@/lib/format";
import { getPrisma } from "@/lib/prisma";
import { expireOverdueSubscriptions } from "@/lib/subscriptions";

export const dynamic = "force-dynamic";

export default async function ClassesPage() {
  const prisma = getPrisma();
  await expireOverdueSubscriptions(prisma);
  const [classes, modules, levels, teachers] = await Promise.all([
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
        _count: {
          select: {
            subscriptions: {
              where: {
                student: { isActive: true },
                status: { in: ["ACTIVE", "EXPIRES_SOON"] },
              },
            },
          },
        },
      },
      orderBy: [{ module: { name: "asc" } }, { level: { order: "asc" } }],
    }),
    prisma.module.findMany({
      where: { isActive: true },
      orderBy: { name: "asc" },
    }),
    prisma.level.findMany({
      where: { isActive: true },
      orderBy: [{ order: "asc" }, { name: "asc" }],
    }),
    prisma.teacher.findMany({ where: { isActive: true }, orderBy: [{ lastName: "asc" }, { firstName: "asc" }] }),
  ]);

  return (
    <main>
      <header className="border-b border-[var(--line)] bg-white px-5 py-4 max-sm:px-4">
        <p className="text-xs font-semibold uppercase tracking-wide text-[var(--brand-blue)]">
          Classes
        </p>
        <h1 className="text-xl font-semibold">Modules, niveaux et classes</h1>
        <p className="mt-1 text-sm text-[var(--muted)]">
          Une classe = module + niveau + enseignant. C&apos;est l&apos;unite de calcul des abonnements et paiements enseignants.
        </p>
      </header>

      <div className="grid grid-cols-[1fr_380px] gap-5 px-5 py-4 max-xl:grid-cols-1 max-sm:px-4">
        <section className="rounded-lg border border-[var(--line)] bg-white shadow-sm">
          <div className="border-b border-[var(--line)] px-5 py-4">
            <h2 className="font-semibold">Classes existantes</h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[820px] text-sm">
              <thead className="bg-slate-50 text-left text-xs uppercase tracking-wide text-[var(--muted)]">
                <tr>
                  <th className="px-5 py-3">Module</th>
                  <th className="px-5 py-3">Niveau</th>
                  <th className="px-5 py-3">Enseignant</th>
                  <th className="px-5 py-3">Prix eleve</th>
                  <th className="px-5 py-3">Tarif prof</th>
                  <th className="px-5 py-3">Abonnements</th>
                  <th className="px-5 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody>
                {classes.map((classItem) => (
                  <tr key={classItem.id} className="border-t border-[var(--line)]">
                    <td className="px-5 py-4 font-semibold">{classItem.module.name}</td>
                    <td className="px-5 py-4">{classItem.level.name}</td>
                    <td className="px-5 py-4">Pr. {fullName(classItem.teacher)}</td>
                    <td className="px-5 py-4 font-mono">{formatDa(classItem.monthlyStudentPrice)}</td>
                    <td className="px-5 py-4 font-mono">{formatDa(classItem.teacherRatePerStudent)}</td>
                    <td className="px-5 py-4 font-mono">{classItem._count.subscriptions}</td>
                    <td className="px-5 py-4">
                      <form action={archiveClass} className="flex justify-end">
                        <input type="hidden" name="classId" value={classItem.id} />
                        <ConfirmSubmitButton
                          title="Supprimer cette classe ?"
                          message={`La classe ${classItem.module.name} - ${classItem.level.name} sera archivee. Les abonnements, paiements et presences restent conserves dans l'historique.`}
                          confirmLabel="Supprimer"
                          className="grid size-9 place-items-center rounded-md border border-red-200 bg-red-50 text-red-700 hover:bg-red-100"
                        >
                          <Trash2 className="size-4" />
                        </ConfirmSubmitButton>
                      </form>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <aside className="space-y-5">
          <form action={createClass} className="rounded-lg border border-[var(--line)] bg-white p-5 shadow-sm">
            <h2 className="font-semibold">Creer classe</h2>
            <label className="mt-4 block text-sm font-medium">
              Module
              <select name="moduleId" className="mt-1 h-11 w-full rounded-md border border-[var(--line)] bg-white px-3">
                {modules.map((module) => <option key={module.id} value={module.id}>{module.name}</option>)}
              </select>
            </label>
            <label className="mt-3 block text-sm font-medium">
              Niveau
              <select name="levelId" className="mt-1 h-11 w-full rounded-md border border-[var(--line)] bg-white px-3">
                {levels.map((level) => <option key={level.id} value={level.id}>{level.name}</option>)}
              </select>
            </label>
            <label className="mt-3 block text-sm font-medium">
              Enseignant
              <select name="teacherId" className="mt-1 h-11 w-full rounded-md border border-[var(--line)] bg-white px-3">
                {teachers.map((teacher) => <option key={teacher.id} value={teacher.id}>{fullName(teacher)}</option>)}
              </select>
            </label>
            <div className="mt-3 grid grid-cols-2 gap-3">
              <label className="text-sm font-medium">
                Prix eleve
                <input type="number" name="monthlyStudentPrice" defaultValue="2500" className="mt-1 h-11 w-full rounded-md border border-[var(--line)] px-3" />
              </label>
              <label className="text-sm font-medium">
                Tarif prof
                <input type="number" name="teacherRatePerStudent" defaultValue="800" className="mt-1 h-11 w-full rounded-md border border-[var(--line)] px-3" />
              </label>
              <label className="text-sm font-medium col-span-2">
                Seances par defaut
                <input type="number" name="defaultSessionCount" defaultValue="12" className="mt-1 h-11 w-full rounded-md border border-[var(--line)] px-3" />
              </label>
            </div>
            <button className="mt-4 h-11 w-full rounded-md bg-[var(--brand-gold)] font-semibold text-[var(--brand-navy)]">
              Creer classe
            </button>
          </form>

          <section className="rounded-lg border border-[var(--line)] bg-white p-5 shadow-sm">
            <form action={createModule}>
              <h2 className="font-semibold">Ajouter module</h2>
              <p className="mt-1 text-xs text-[var(--muted)]">
                Si le module existe deja, sa couleur est mise a jour au lieu de bloquer.
              </p>
              <input name="name" required placeholder="Nom module" className="mt-3 h-11 w-full rounded-md border border-[var(--line)] px-3" />
              <input name="color" placeholder="#4A9FD4" className="mt-3 h-11 w-full rounded-md border border-[var(--line)] px-3" />
              <button className="mt-3 h-10 w-full rounded-md border border-[var(--line)] font-semibold">Ajouter</button>
            </form>
            <div className="mt-4 flex flex-wrap gap-2">
              {modules.map((module) => (
                <form
                  key={module.id}
                  action={archiveModule}
                  className="flex items-center gap-1 rounded-full border border-slate-200 bg-slate-50 px-3 py-1"
                  style={module.color ? { borderColor: module.color } : undefined}
                >
                  <input type="hidden" name="moduleId" value={module.id} />
                  <span className="text-xs font-semibold">{module.name}</span>
                  <ConfirmSubmitButton
                    title="Supprimer ce module ?"
                    message={`Le module ${module.name} sera archive. Les classes et plannings lies seront desactives, sans supprimer l'historique.`}
                    confirmLabel="Supprimer"
                    className="grid size-6 place-items-center rounded-full text-red-600 hover:bg-red-50"
                  >
                    <Trash2 className="size-3.5" />
                  </ConfirmSubmitButton>
                </form>
              ))}
            </div>
          </section>

          <section className="rounded-lg border border-[var(--line)] bg-white p-5 shadow-sm">
            <form action={createLevel}>
              <h2 className="font-semibold">Ajouter niveau</h2>
              <p className="mt-1 text-xs text-[var(--muted)]">
                Selection rapide en carrousel, ou saisie libre pour un autre niveau.
              </p>
              <div className="mt-3">
                <LevelPicker name="name" label="Choisir niveau" orderName="order" />
              </div>
              <button className="mt-3 h-10 w-full rounded-md border border-[var(--line)] font-semibold">Ajouter</button>
            </form>
            <div className="mt-4 flex flex-wrap gap-2">
              {levels.map((level) => (
                <form
                  key={level.id}
                  action={archiveLevel}
                  className="flex items-center gap-1 rounded-full border border-slate-200 bg-slate-50 px-3 py-1"
                >
                  <input type="hidden" name="levelId" value={level.id} />
                  <span className="text-xs font-semibold">{level.name}</span>
                  <ConfirmSubmitButton
                    title="Supprimer ce niveau ?"
                    message={`Le niveau ${level.name} sera archive. Les classes et plannings lies seront desactives, sans supprimer l'historique.`}
                    confirmLabel="Supprimer"
                    className="grid size-6 place-items-center rounded-full text-red-600 hover:bg-red-50"
                  >
                    <Trash2 className="size-3.5" />
                  </ConfirmSubmitButton>
                </form>
              ))}
            </div>
          </section>

          <form action={createStandardLevels} className="rounded-lg border border-blue-100 bg-blue-50 p-5 shadow-sm">
            <h2 className="font-semibold text-[var(--brand-navy)]">
              Niveaux standards
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              Ajoute automatiquement 1 AP a 5 AP, 1 AM a 4 AM et 1ere a 3eme lycee.
            </p>
            <button className="mt-3 h-10 w-full rounded-md bg-white font-semibold text-[var(--brand-blue)]">
              Ajouter les niveaux manquants
            </button>
          </form>
        </aside>
      </div>
    </main>
  );
}
