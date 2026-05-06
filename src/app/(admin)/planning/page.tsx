import { PlanningBoard } from "@/app/(admin)/planning/planning-board";
import { getPrisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export default async function PlanningPage() {
  const prisma = getPrisma();
  const [classes, schedules] = await Promise.all([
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
    prisma.classSchedule.findMany({
      where: {
        isActive: true,
        class: {
          isActive: true,
          module: { isActive: true },
          level: { isActive: true },
          teacher: { isActive: true },
        },
      },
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
  const classOptions = classes.map((classItem) => ({
    id: classItem.id,
    module: { name: classItem.module.name },
    level: { name: classItem.level.name },
    teacher: {
      firstName: classItem.teacher.firstName,
      lastName: classItem.teacher.lastName,
    },
  }));
  const scheduleOptions = schedules.map((schedule) => ({
    id: schedule.id,
    classId: schedule.classId,
    dayOfWeek: schedule.dayOfWeek,
    startTime: schedule.startTime,
    endTime: schedule.endTime,
    room: schedule.room,
    notes: schedule.notes,
    class: {
      id: schedule.class.id,
      module: { name: schedule.class.module.name },
      level: { name: schedule.class.level.name },
      teacher: {
        firstName: schedule.class.teacher.firstName,
        lastName: schedule.class.teacher.lastName,
      },
    },
  }));

  return (
    <main>
      <header className="border-b border-[var(--line)] bg-white px-5 py-4 max-sm:px-4">
        <p className="text-xs font-semibold uppercase tracking-wide text-[var(--brand-blue)]">
          Planning
        </p>
        <h1 className="text-xl font-semibold">Emploi du temps hebdomadaire</h1>
        <p className="mt-1 text-sm text-[var(--muted)]">
          Ajuster les creneaux de la semaine: ajouter, modifier ou supprimer les seances planifiees.
        </p>
      </header>

      <PlanningBoard classes={classOptions} schedules={scheduleOptions} />
    </main>
  );
}
