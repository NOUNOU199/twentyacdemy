import Link from "next/link";
import { Check, ChevronDown, ClipboardCheck, Search, X } from "lucide-react";
import {
  AttendanceStatus,
  SubscriptionStatus,
} from "@/generated/prisma/client";
import { saveClassAttendance } from "@/app/(admin)/presences/actions";
import { formatDayMonth, getTodayInputValue, nextUtcDay, parseInputDate } from "@/lib/dates";
import { fullName } from "@/lib/format";
import { classLabel } from "@/lib/planning";
import { getPrisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

type PresencesPageProps = {
  searchParams?: Promise<{ classId?: string; date?: string; saved?: string }>;
};

function attendanceStyle(status?: AttendanceStatus) {
  if (status === AttendanceStatus.ABSENT) {
    return "border-red-200 bg-red-50 text-red-700";
  }

  if (status === AttendanceStatus.PRESENT) {
    return "border-emerald-200 bg-emerald-50 text-emerald-700";
  }

  return "border-slate-200 bg-slate-50 text-slate-600";
}

export default async function PresencesPage({ searchParams }: PresencesPageProps) {
  const params = (await searchParams) ?? {};
  const prisma = getPrisma();
  const dateValue = params.date ?? getTodayInputValue();
  const sessionDate = parseInputDate(dateValue);
  const nextSessionDate = nextUtcDay(sessionDate);

  const classes = await prisma.class.findMany({
    where: { isActive: true },
    include: {
      module: true,
      level: true,
      teacher: true,
      _count: {
        select: {
              subscriptions: {
                where: {
                  student: { isActive: true },
                  status: { in: [SubscriptionStatus.ACTIVE, SubscriptionStatus.EXPIRES_SOON] },
              startDate: { lte: nextSessionDate },
              expirationDate: { gte: sessionDate },
            },
          },
        },
      },
    },
    orderBy: [{ module: { name: "asc" } }, { level: { order: "asc" } }],
  });

  const selectedClassId = params.classId ?? classes[0]?.id ?? "";
  const selectedClass = classes.find((classItem) => classItem.id === selectedClassId);

  const subscriptions = selectedClassId
    ? await prisma.subscription.findMany({
        where: {
          classId: selectedClassId,
          student: { isActive: true },
          startDate: { lte: nextSessionDate },
          expirationDate: { gte: sessionDate },
          OR: [
            { status: { in: [SubscriptionStatus.ACTIVE, SubscriptionStatus.EXPIRES_SOON] } },
            {
              attendances: {
                some: {
                  OR: [
                    { sessionDate },
                    {
                      attendedAt: {
                        gte: sessionDate,
                        lt: nextSessionDate,
                      },
                    },
                  ],
                },
              },
            },
          ],
        },
        include: {
          student: true,
          attendances: {
            where: {
              OR: [
                { sessionDate },
                {
                  attendedAt: {
                    gte: sessionDate,
                    lt: nextSessionDate,
                  },
                },
              ],
            },
            take: 1,
          },
        },
        orderBy: [{ student: { lastName: "asc" } }, { student: { firstName: "asc" } }],
      })
    : [];

  const attendanceHistoryRows = await prisma.sessionAttendance.findMany({
    include: {
      student: true,
      subscription: {
        include: {
          class: {
            include: {
              module: true,
              level: true,
              teacher: true,
            },
          },
        },
      },
    },
    orderBy: [{ attendedAt: "desc" }, { createdAt: "desc" }],
    take: 300,
  });

  const attendanceHistoryMap = new Map<
    string,
    {
      key: string;
      classId: string;
      className: string;
      date: Date;
      dateValue: string;
      presentStudents: { key: string; name: string }[];
      absentStudents: { key: string; name: string }[];
      total: number;
    }
  >();

  for (const attendance of attendanceHistoryRows) {
    const historyDate = attendance.sessionDate ?? attendance.attendedAt;
    const historyDateValue = getTodayInputValue(historyDate);
    const classItem = attendance.subscription.class;
    const historyKey = `${classItem.id}-${historyDateValue}`;
    let historyGroup = attendanceHistoryMap.get(historyKey);

    if (!historyGroup) {
      historyGroup = {
        key: historyKey,
        classId: classItem.id,
        className: classLabel(classItem),
        date: historyDate,
        dateValue: historyDateValue,
        presentStudents: [],
        absentStudents: [],
        total: 0,
      };
      attendanceHistoryMap.set(historyKey, historyGroup);
    }

    historyGroup.total += 1;

    if (attendance.status === AttendanceStatus.ABSENT) {
      historyGroup.absentStudents.push({
        key: attendance.id,
        name: fullName(attendance.student),
      });
    } else {
      historyGroup.presentStudents.push({
        key: attendance.id,
        name: fullName(attendance.student),
      });
    }
  }

  const attendanceHistory = Array.from(attendanceHistoryMap.values()).slice(0, 12);

  const presentCount = subscriptions.filter(
    (subscription) => subscription.attendances[0]?.status === AttendanceStatus.PRESENT,
  ).length;
  const absentCount = subscriptions.filter(
    (subscription) => subscription.attendances[0]?.status === AttendanceStatus.ABSENT,
  ).length;
  const pendingCount = subscriptions.length - presentCount - absentCount;
  const isCorrection = subscriptions.some((subscription) => subscription.attendances.length > 0);

  return (
    <main>
      <header className="border-b border-[var(--line)] bg-white px-5 py-4 max-sm:px-4">
        <p className="text-xs font-semibold uppercase tracking-wide text-[var(--brand-blue)]">
          Presence par classe
        </p>
        <h1 className="text-xl font-semibold">Appel de seance</h1>
        <p className="mt-1 text-sm text-[var(--muted)]">
          Choisir une classe et une date, puis valider les presents et absents pour tous les eleves.
        </p>
      </header>

      <section className="space-y-5 px-5 py-4 max-sm:px-4">
        <form className="rounded-lg border border-[var(--line)] bg-white p-5 shadow-sm">
          <div className="grid grid-cols-[1fr_220px_auto] items-end gap-3 max-lg:grid-cols-1">
            <label className="text-sm font-medium">
              Classe
              <select
                name="classId"
                defaultValue={selectedClassId}
                className="mt-1 h-11 w-full rounded-md border border-[var(--line)] bg-white px-3 text-sm"
              >
                {classes.map((classItem) => (
                  <option key={classItem.id} value={classItem.id}>
                    {classLabel(classItem)} - {classItem._count.subscriptions} eleves actifs
                  </option>
                ))}
              </select>
            </label>
            <label className="text-sm font-medium">
              Date de seance
              <input
                type="date"
                name="date"
                defaultValue={dateValue}
                className="mt-1 h-11 w-full rounded-md border border-[var(--line)] px-3"
              />
            </label>
            <button className="flex h-11 items-center justify-center gap-2 rounded-md bg-[var(--brand-navy)] px-4 text-sm font-semibold text-white">
              <Search className="size-4" />
              Afficher
            </button>
          </div>
        </form>

        {params.saved ? (
          <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-semibold text-emerald-700">
            Presence sauvegardee pour le {formatDayMonth(sessionDate)}.
          </div>
        ) : null}

        <div className="grid grid-cols-4 gap-4 max-lg:grid-cols-2 max-sm:grid-cols-1">
          <div className="rounded-lg border border-[var(--line)] bg-white p-4 shadow-sm">
            <p className="text-sm text-[var(--muted)]">Classe</p>
            <p className="mt-2 font-semibold">
              {selectedClass ? classLabel(selectedClass) : "Aucune classe"}
            </p>
          </div>
          <div className={`rounded-lg border p-4 shadow-sm ${attendanceStyle(AttendanceStatus.PRESENT)}`}>
            <p className="text-sm">Presents</p>
            <p className="mt-2 font-mono text-2xl font-semibold">{presentCount}</p>
          </div>
          <div className={`rounded-lg border p-4 shadow-sm ${attendanceStyle(AttendanceStatus.ABSENT)}`}>
            <p className="text-sm">Absents</p>
            <p className="mt-2 font-mono text-2xl font-semibold">{absentCount}</p>
          </div>
          <div className={`rounded-lg border p-4 shadow-sm ${attendanceStyle()}`}>
            <p className="text-sm">A verifier</p>
            <p className="mt-2 font-mono text-2xl font-semibold">{pendingCount}</p>
          </div>
        </div>

        <form action={saveClassAttendance} className="rounded-lg border border-[var(--line)] bg-white shadow-sm">
          <input type="hidden" name="classId" value={selectedClassId} />
          <input type="hidden" name="sessionDate" value={dateValue} />

          <div className="flex items-center justify-between gap-3 border-b border-[var(--line)] px-5 py-4 max-md:flex-col max-md:items-stretch">
            <div>
              <h2 className="font-semibold">
                Liste des eleves - {formatDayMonth(sessionDate)}
              </h2>
              <div className="mt-2 flex flex-wrap gap-2 text-xs font-semibold">
                <span className="rounded-full bg-slate-50 px-3 py-1 text-[var(--muted)]">
                  Mode: {isCorrection ? "Correction d'une seance deja validee" : "Nouvelle validation"}
                </span>
                <span className="rounded-full bg-blue-50 px-3 py-1 text-[var(--brand-blue)]">
                  Seuls les presents consomment une seance
                </span>
                <span className="rounded-full bg-emerald-50 px-3 py-1 text-emerald-700">
                  Correction = recalcul automatique
                </span>
              </div>
              <p className="mt-2 max-w-3xl text-xs leading-5 text-[var(--muted)]">
                Regle fiable: un etudiant ne peut avoir qu&apos;une presence par abonnement et par date.
                Present retire 1 seance; absent garde le solde. En correction, le solde est recalcule depuis toutes les dates marquees Present.
              </p>
            </div>
            <button
              disabled={subscriptions.length === 0}
              className="flex h-11 items-center justify-center gap-2 rounded-md bg-[var(--brand-gold)] px-4 text-sm font-semibold text-[var(--brand-navy)] disabled:bg-slate-200"
            >
              <ClipboardCheck className="size-4" />
              {isCorrection ? "Corriger la presence" : "Valider la presence"}
            </button>
          </div>

          <div className="divide-y divide-[var(--line)]">
            {subscriptions.map((subscription) => {
              const existingAttendance = subscription.attendances[0];
              const defaultStatus = existingAttendance?.status ?? AttendanceStatus.PRESENT;

              return (
                <div
                  key={subscription.id}
                  className="grid grid-cols-[1fr_260px_220px] items-center gap-4 px-5 py-4 max-xl:grid-cols-1"
                >
                  <input type="hidden" name="subscriptionId" value={subscription.id} />
                  <div>
                    <Link
                      href={`/etudiants/${subscription.studentId}`}
                      prefetch={false}
                      className="font-semibold hover:text-[var(--brand-blue)]"
                    >
                      {fullName(subscription.student)}
                    </Link>
                    <p className="text-sm text-[var(--muted)]">
                      Parent: {subscription.student.parentName} - {subscription.student.parentPhone}
                    </p>
                    <p className="mt-1 text-xs text-[var(--muted)]">
                      Seances restantes: {subscription.remainingSessions} / {subscription.totalSessions}
                    </p>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <label className={`flex cursor-pointer items-center justify-center gap-2 rounded-md border px-3 py-2 text-sm font-semibold ${attendanceStyle(AttendanceStatus.PRESENT)}`}>
                      <input
                        type="radio"
                        name={`attendanceStatus_${subscription.id}`}
                        value={AttendanceStatus.PRESENT}
                        defaultChecked={defaultStatus === AttendanceStatus.PRESENT}
                        className="size-4"
                      />
                      <Check className="size-4" />
                      Present
                    </label>
                    <label className={`flex cursor-pointer items-center justify-center gap-2 rounded-md border px-3 py-2 text-sm font-semibold ${attendanceStyle(AttendanceStatus.ABSENT)}`}>
                      <input
                        type="radio"
                        name={`attendanceStatus_${subscription.id}`}
                        value={AttendanceStatus.ABSENT}
                        defaultChecked={defaultStatus === AttendanceStatus.ABSENT}
                        className="size-4"
                      />
                      <X className="size-4" />
                      Absent
                    </label>
                  </div>

                  <input
                    name={`notes_${subscription.id}`}
                    defaultValue={existingAttendance?.notes ?? ""}
                    placeholder="Note optionnelle"
                    className="h-11 rounded-md border border-[var(--line)] px-3 text-sm"
                  />
                </div>
              );
            })}

            {subscriptions.length === 0 ? (
              <div className="p-8 text-center text-sm text-[var(--muted)]">
                Aucun eleve actif pour cette classe et cette date.
              </div>
            ) : null}
          </div>
        </form>

        <section className="rounded-lg border border-[var(--line)] bg-white shadow-sm">
          <div className="flex items-center justify-between gap-3 border-b border-[var(--line)] px-5 py-4 max-md:flex-col max-md:items-start">
            <div>
              <h2 className="font-semibold">Historique des seances validees</h2>
              <p className="text-sm text-[var(--muted)]">
                Chaque carte garde la date, la classe, les presents et les absents deja valides.
              </p>
            </div>
            <span className="rounded-full bg-slate-50 px-3 py-1 font-mono text-sm text-[var(--muted)]">
              {attendanceHistory.length} seances
            </span>
          </div>

          <div className="space-y-3 p-5">
            {attendanceHistory.map((history) => (
              <details key={history.key} className="group rounded-lg border border-[var(--line)] bg-white">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-3 px-4 py-3 [&::-webkit-details-marker]:hidden">
                  <div className="min-w-0">
                    <p className="truncate font-semibold">{history.className}</p>
                    <p className="text-sm text-[var(--muted)]">
                      {formatDayMonth(history.date)} - {history.presentStudents.length} presents - {history.absentStudents.length} absents
                    </p>
                  </div>
                  <ChevronDown className="size-4 shrink-0 text-[var(--muted)] transition group-open:rotate-180" />
                </summary>

                <div className="border-t border-[var(--line)] p-4">
                  <div className="mb-3 flex justify-end">
                    <Link
                      href={`/presences?classId=${history.classId}&date=${history.dateValue}`}
                      prefetch={false}
                      className="rounded-md border border-[var(--line)] px-3 py-2 text-xs font-semibold hover:bg-slate-50"
                    >
                      Corriger cette seance
                    </Link>
                  </div>
                  <div className="grid grid-cols-2 gap-3 max-md:grid-cols-1">
                  <div className={`rounded-md border p-3 ${attendanceStyle(AttendanceStatus.PRESENT)}`}>
                    <p className="flex items-center gap-2 text-sm font-semibold">
                      <Check className="size-4" />
                      Presents ({history.presentStudents.length})
                    </p>
                    <div className="mt-2 flex flex-wrap gap-2">
                      {history.presentStudents.map((student) => (
                        <span key={student.key} className="rounded-full bg-white/70 px-2 py-1 text-xs">
                          {student.name}
                        </span>
                      ))}
                      {history.presentStudents.length === 0 ? (
                        <span className="text-xs">Aucun present.</span>
                      ) : null}
                    </div>
                  </div>

                  <div className={`rounded-md border p-3 ${attendanceStyle(AttendanceStatus.ABSENT)}`}>
                    <p className="flex items-center gap-2 text-sm font-semibold">
                      <X className="size-4" />
                      Absents ({history.absentStudents.length})
                    </p>
                    <div className="mt-2 flex flex-wrap gap-2">
                      {history.absentStudents.map((student) => (
                        <span key={student.key} className="rounded-full bg-white/70 px-2 py-1 text-xs">
                          {student.name}
                        </span>
                      ))}
                      {history.absentStudents.length === 0 ? (
                        <span className="text-xs">Aucun absent.</span>
                      ) : null}
                    </div>
                  </div>
                  </div>
                </div>
              </details>
            ))}

            {attendanceHistory.length === 0 ? (
              <div className="rounded-lg border border-dashed border-slate-200 bg-slate-50 p-8 text-center text-sm text-[var(--muted)]">
                Aucun historique pour le moment. Il apparaitra apres la premiere validation.
              </div>
            ) : null}
          </div>
        </section>
      </section>
    </main>
  );
}
