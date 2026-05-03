import { CalendarDays, PlusCircle, Trash2 } from "lucide-react";
import {
  createScheduleSlot,
  deleteScheduleSlot,
  updateScheduleSlot,
} from "@/app/(admin)/planning/actions";
import { classLabel, weekDays } from "@/lib/planning";
import { getPrisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export default async function PlanningPage() {
  const prisma = getPrisma();
  const [classes, schedules] = await Promise.all([
    prisma.class.findMany({
      where: { isActive: true },
      include: {
        module: true,
        level: true,
        teacher: true,
      },
      orderBy: [{ module: { name: "asc" } }, { level: { order: "asc" } }],
    }),
    prisma.classSchedule.findMany({
      where: { isActive: true },
      include: {
        class: {
          include: {
            module: true,
            level: true,
            teacher: true,
          },
        },
      },
      orderBy: [{ dayOfWeek: "asc" }, { startTime: "asc" }],
    }),
  ]);

  const schedulesByDay = weekDays.map((day) => ({
    ...day,
    schedules: schedules.filter((schedule) => schedule.dayOfWeek === day.value),
  }));

  return (
    <main>
      <header className="border-b border-[var(--line)] bg-white px-7 py-5 max-sm:px-4">
        <p className="text-xs font-semibold uppercase tracking-wide text-[var(--brand-blue)]">
          Planning
        </p>
        <h1 className="text-xl font-semibold">Emploi du temps hebdomadaire</h1>
        <p className="mt-1 text-sm text-[var(--muted)]">
          Ajuster les creneaux de la semaine: ajouter, modifier ou supprimer les seances planifiees.
        </p>
      </header>

      <section className="grid grid-cols-[1fr_380px] gap-5 px-7 py-6 max-2xl:grid-cols-1 max-sm:px-4">
        <div className="rounded-lg border border-[var(--line)] bg-white shadow-sm">
          <div className="flex items-center justify-between gap-3 border-b border-[var(--line)] px-5 py-4 max-md:flex-col max-md:items-start">
            <div>
              <h2 className="font-semibold">Semaine</h2>
              <p className="text-sm text-[var(--muted)]">
                Les colonnes restent visibles meme si aucun horaire n&apos;est encore cree.
              </p>
            </div>
            <div className="flex items-center gap-2 rounded-md bg-slate-50 px-3 py-2 text-sm text-[var(--muted)]">
              <CalendarDays className="size-4" />
              {schedules.length} creneaux
            </div>
          </div>

          <div className="grid grid-cols-7 gap-0 overflow-x-auto max-2xl:min-w-[1180px]">
            {schedulesByDay.map((day) => (
              <div key={day.value} className="min-h-[560px] border-r border-[var(--line)] last:border-r-0">
                <div className="sticky top-0 border-b border-[var(--line)] bg-slate-50 px-3 py-3">
                  <p className="text-sm font-semibold">{day.label}</p>
                  <p className="text-xs text-[var(--muted)]">{day.schedules.length} seances</p>
                </div>

                <div className="space-y-3 p-3">
                  {day.schedules.map((schedule) => (
                    <details
                      key={schedule.id}
                      className="group rounded-lg border border-blue-100 bg-blue-50 shadow-sm open:border-[var(--brand-blue)] open:bg-white"
                    >
                      <summary className="cursor-pointer list-none p-3 [&::-webkit-details-marker]:hidden">
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <p className="font-mono text-sm font-semibold text-[var(--brand-navy)]">
                              {schedule.startTime} - {schedule.endTime}
                            </p>
                            <p className="mt-1 text-sm font-semibold">
                              {schedule.class.module.name}
                            </p>
                            <p className="text-xs text-[var(--muted)]">
                              {schedule.class.level.name} - Pr. {schedule.class.teacher.firstName} {schedule.class.teacher.lastName}
                            </p>
                          </div>
                        </div>
                        {schedule.room ? (
                          <p className="mt-2 rounded-md bg-white/70 px-2 py-1 text-xs font-semibold">
                            Salle: {schedule.room}
                          </p>
                        ) : null}
                        {schedule.notes ? (
                          <p className="mt-2 text-xs text-[var(--muted)]">{schedule.notes}</p>
                        ) : null}
                        <p className="mt-2 text-[11px] font-semibold uppercase tracking-wide text-[var(--brand-blue)]">
                          Cliquer pour modifier / supprimer
                        </p>
                      </summary>

                      <div className="space-y-3 border-t border-blue-100 bg-white p-3">
                        <form action={updateScheduleSlot} className="space-y-3">
                          <input type="hidden" name="scheduleId" value={schedule.id} />
                          <label className="block text-xs font-semibold text-[var(--muted)]">
                            Classe
                            <select
                              name="classId"
                              defaultValue={schedule.classId}
                              className="mt-1 h-10 w-full rounded-md border border-[var(--line)] bg-white px-2 text-sm"
                            >
                              {classes.map((classItem) => (
                                <option key={classItem.id} value={classItem.id}>
                                  {classLabel(classItem)}
                                </option>
                              ))}
                            </select>
                          </label>
                          <label className="block text-xs font-semibold text-[var(--muted)]">
                            Jour
                            <select
                              name="dayOfWeek"
                              defaultValue={schedule.dayOfWeek}
                              className="mt-1 h-10 w-full rounded-md border border-[var(--line)] bg-white px-2 text-sm"
                            >
                              {weekDays.map((weekDay) => (
                                <option key={weekDay.value} value={weekDay.value}>
                                  {weekDay.label}
                                </option>
                              ))}
                            </select>
                          </label>
                          <div className="grid grid-cols-2 gap-2">
                            <label className="text-xs font-semibold text-[var(--muted)]">
                              Debut
                              <input
                                type="time"
                                name="startTime"
                                defaultValue={schedule.startTime}
                                className="mt-1 h-10 w-full rounded-md border border-[var(--line)] px-2 text-sm"
                              />
                            </label>
                            <label className="text-xs font-semibold text-[var(--muted)]">
                              Fin
                              <input
                                type="time"
                                name="endTime"
                                defaultValue={schedule.endTime}
                                className="mt-1 h-10 w-full rounded-md border border-[var(--line)] px-2 text-sm"
                              />
                            </label>
                          </div>
                          <input
                            name="room"
                            defaultValue={schedule.room ?? ""}
                            placeholder="Salle"
                            className="h-10 w-full rounded-md border border-[var(--line)] px-2 text-sm"
                          />
                          <input
                            name="notes"
                            defaultValue={schedule.notes ?? ""}
                            placeholder="Note"
                            className="h-10 w-full rounded-md border border-[var(--line)] px-2 text-sm"
                          />
                          <button className="h-10 w-full rounded-md bg-[var(--brand-blue)] text-sm font-semibold text-white">
                            Modifier
                          </button>
                        </form>
                        <form action={deleteScheduleSlot}>
                          <input type="hidden" name="scheduleId" value={schedule.id} />
                          <button className="flex h-10 w-full items-center justify-center gap-2 rounded-md border border-red-200 bg-red-50 text-sm font-semibold text-red-700">
                            <Trash2 className="size-4" />
                            Supprimer
                          </button>
                        </form>
                      </div>
                    </details>
                  ))}

                  {day.schedules.length === 0 ? (
                    <div className="rounded-lg border border-dashed border-slate-200 bg-slate-50 p-4 text-center text-xs text-[var(--muted)]">
                      Horaire vide
                    </div>
                  ) : null}
                </div>
              </div>
            ))}
          </div>
        </div>

        <aside className="space-y-5">
          <form action={createScheduleSlot} className="rounded-lg border border-[var(--line)] bg-white p-5 shadow-sm">
            <div className="flex items-center gap-2">
              <PlusCircle className="size-5 text-[var(--brand-blue)]" />
              <h2 className="font-semibold">Ajouter seance</h2>
            </div>

            <label className="mt-4 block text-sm font-medium">
              Classe
              <select name="classId" className="mt-1 h-11 w-full rounded-md border border-[var(--line)] bg-white px-3 text-sm">
                {classes.map((classItem) => (
                  <option key={classItem.id} value={classItem.id}>
                    {classLabel(classItem)}
                  </option>
                ))}
              </select>
            </label>

            <label className="mt-3 block text-sm font-medium">
              Jour
              <select name="dayOfWeek" className="mt-1 h-11 w-full rounded-md border border-[var(--line)] bg-white px-3">
                {weekDays.map((day) => (
                  <option key={day.value} value={day.value}>{day.label}</option>
                ))}
              </select>
            </label>

            <div className="mt-3 grid grid-cols-2 gap-3">
              <label className="text-sm font-medium">
                Debut
                <input type="time" name="startTime" required className="mt-1 h-11 w-full rounded-md border border-[var(--line)] px-3" />
              </label>
              <label className="text-sm font-medium">
                Fin
                <input type="time" name="endTime" required className="mt-1 h-11 w-full rounded-md border border-[var(--line)] px-3" />
              </label>
            </div>

            <input
              name="room"
              placeholder="Salle optionnelle"
              className="mt-3 h-11 w-full rounded-md border border-[var(--line)] px-3"
            />
            <textarea
              name="notes"
              rows={3}
              placeholder="Note optionnelle"
              className="mt-3 w-full rounded-md border border-[var(--line)] p-3"
            />
            <button className="mt-4 h-11 w-full rounded-md bg-[var(--brand-gold)] font-semibold text-[var(--brand-navy)]">
              Ajouter au planning
            </button>
          </form>

          <div className="rounded-lg border border-blue-100 bg-blue-50 p-4 text-sm text-[var(--brand-navy)]">
            Cliquer sur une seance dans la grille pour ouvrir ses actions de modification ou suppression.
          </div>
        </aside>
      </section>
    </main>
  );
}
