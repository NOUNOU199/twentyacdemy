"use client";

import { useState } from "react";
import { ChevronDown, Clock, MapPin, Pencil, PlusCircle, Trash2, X } from "lucide-react";
import {
  createScheduleSlot,
  deleteScheduleSlot,
  updateScheduleSlot,
} from "@/app/(admin)/planning/actions";
import { ConfirmSubmitButton } from "@/components/confirm-submit-button";
import { classLabel, weekDays } from "@/lib/planning";

type ClassOption = {
  id: string;
  module: { name: string };
  level: { name: string };
  teacher: { firstName: string; lastName: string };
};

type ScheduleOption = {
  id: string;
  classId: string;
  dayOfWeek: number;
  startTime: string;
  endTime: string;
  room: string | null;
  notes: string | null;
  class: ClassOption;
};

type PlanningBoardProps = {
  classes: ClassOption[];
  schedules: ScheduleOption[];
};

function toMinutes(value: string) {
  const [hours, minutes] = value.split(":").map(Number);
  return hours * 60 + minutes;
}

function getOverlapGroups(schedules: ScheduleOption[]) {
  const sortedSchedules = [...schedules].sort((first, second) => {
    if (first.startTime === second.startTime) return first.endTime.localeCompare(second.endTime);
    return first.startTime.localeCompare(second.startTime);
  });

  const groups: ScheduleOption[][] = [];

  for (const schedule of sortedSchedules) {
    const lastGroup = groups.at(-1);
    const overlapsLastGroup = lastGroup?.some(
      (groupSchedule) =>
        toMinutes(schedule.startTime) < toMinutes(groupSchedule.endTime) &&
        toMinutes(schedule.endTime) > toMinutes(groupSchedule.startTime),
    );

    if (!lastGroup || !overlapsLastGroup) {
      groups.push([schedule]);
    } else {
      lastGroup.push(schedule);
    }
  }

  return groups;
}

export function PlanningBoard({ classes, schedules }: PlanningBoardProps) {
  const [selectedSchedule, setSelectedSchedule] = useState<ScheduleOption | null>(null);
  const [expandedDays, setExpandedDays] = useState<Set<number>>(new Set());
  const schedulesByDay = weekDays.map((day) => ({
    ...day,
    groups: getOverlapGroups(schedules.filter((schedule) => schedule.dayOfWeek === day.value)),
  }));

  function toggleDay(dayValue: number) {
    setExpandedDays((current) => {
      const next = new Set(current);
      if (next.has(dayValue)) {
        next.delete(dayValue);
      } else {
        next.add(dayValue);
      }
      return next;
    });
  }

  return (
    <section className="grid grid-cols-[1fr_340px] gap-5 px-5 py-4 max-2xl:grid-cols-1 max-sm:px-4">
      <div className="rounded-lg border border-[var(--line)] bg-white shadow-sm">
        <div className="flex items-center justify-between gap-3 border-b border-[var(--line)] px-5 py-4 max-md:flex-col max-md:items-start">
          <div>
            <h2 className="font-semibold">Semaine</h2>
            <p className="text-sm text-[var(--muted)]">
              Chaque jour se deplie pour garder le planning lisible meme avec beaucoup de creneaux.
            </p>
          </div>
          <div className="flex items-center gap-2 rounded-md bg-slate-50 px-3 py-2 text-sm text-[var(--muted)]">
            <Clock className="size-4" />
            {schedules.length} creneaux
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 p-4 md:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
          {schedulesByDay.map((day) => {
            const expanded = expandedDays.has(day.value);
            const visibleGroups = expanded ? day.groups : day.groups.slice(0, 3);
            const hiddenCount = Math.max(0, day.groups.length - visibleGroups.length);
            const daySessionsCount = day.groups.reduce((count, group) => count + group.length, 0);

            return (
            <article key={day.value} className="min-h-[260px] rounded-lg border border-[var(--line)] bg-[var(--surface-soft)]">
              <div className="flex items-center justify-between gap-3 border-b border-[var(--line)] bg-white px-3 py-3">
                <div>
                  <p className="text-sm font-semibold">{day.label}</p>
                  <p className="text-xs text-[var(--muted)]">{daySessionsCount} seances</p>
                </div>
                {day.groups.length > 3 ? (
                  <button
                    type="button"
                    onClick={() => toggleDay(day.value)}
                    className="flex min-h-9 items-center gap-1 rounded-md border border-[var(--line)] bg-white px-2 text-xs font-semibold hover:bg-slate-50"
                  >
                    {expanded ? "Reduire" : `+${hiddenCount}`}
                    <ChevronDown className={`size-3.5 transition ${expanded ? "rotate-180" : ""}`} />
                  </button>
                ) : null}
              </div>

              <div className="space-y-3 p-3">
                {visibleGroups.map((group) => (
                  <div
                    key={group.map((schedule) => schedule.id).join("-")}
                    className="grid gap-2"
                    style={{ gridTemplateColumns: `repeat(${Math.min(group.length, 2)}, minmax(0, 1fr))` }}
                  >
                    {group.map((schedule) => (
                      <button
                        key={schedule.id}
                        type="button"
                        onClick={() => setSelectedSchedule(schedule)}
                        className="min-w-0 rounded-lg border border-blue-100 bg-blue-50 p-3 text-left shadow-sm hover:border-[var(--brand-blue)] hover:bg-white"
                      >
                        <p className="truncate font-mono text-xs font-semibold text-[var(--brand-navy)]">
                          {schedule.startTime} - {schedule.endTime}
                        </p>
                        <p className="mt-1 truncate text-sm font-semibold">
                          {schedule.class.module.name}
                        </p>
                        <p className="truncate text-xs text-[var(--muted)]">
                          {schedule.class.level.name}
                        </p>
                        <p className="mt-1 truncate text-xs text-[var(--muted)]">
                          Pr. {schedule.class.teacher.firstName} {schedule.class.teacher.lastName}
                        </p>
                        {schedule.room ? (
                          <p className="mt-2 flex items-center gap-1 rounded-md bg-white/70 px-2 py-1 text-xs font-semibold">
                            <MapPin className="size-3" />
                            {schedule.room}
                          </p>
                        ) : null}
                      </button>
                    ))}
                  </div>
                ))}

                {hiddenCount > 0 ? (
                  <button
                    type="button"
                    onClick={() => toggleDay(day.value)}
                    className="min-h-10 w-full rounded-md border border-dashed border-[var(--line)] bg-white text-sm font-semibold text-[var(--brand-blue)] hover:bg-blue-50"
                  >
                    Voir {hiddenCount} groupe{hiddenCount > 1 ? "s" : ""} de plus
                  </button>
                ) : null}

                {day.groups.length === 0 ? (
                  <div className="rounded-lg border border-dashed border-slate-200 bg-slate-50 p-4 text-center text-xs text-[var(--muted)]">
                    Horaire vide
                  </div>
                ) : null}
              </div>
            </article>
            );
          })}
        </div>
      </div>

      <aside className="space-y-5">
        <form action={createScheduleSlot} className="rounded-lg border border-[var(--line)] bg-white p-5 shadow-sm">
          <div className="flex items-center gap-2">
            <PlusCircle className="size-5 text-[var(--brand-blue)]" />
            <h2 className="font-semibold">Ajouter seance</h2>
          </div>

          <ScheduleFields classes={classes} />

          <button className="mt-4 h-11 w-full rounded-md bg-[var(--brand-gold)] font-semibold text-[var(--brand-navy)]">
            Ajouter au planning
          </button>
        </form>

        <div className="rounded-lg border border-blue-100 bg-blue-50 p-4 text-sm text-[var(--brand-navy)]">
          Une salle ne peut pas etre reservee sur deux creneaux qui se chevauchent.
        </div>
      </aside>

      {selectedSchedule ? (
        <div className="fixed inset-0 z-50 grid place-items-center bg-slate-950/40 p-4">
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="planning-dialog-title"
            className="w-full max-w-lg rounded-lg border border-[var(--line)] bg-white shadow-xl"
          >
            <div className="flex items-center justify-between border-b border-[var(--line)] px-5 py-4">
              <div>
                <h2 id="planning-dialog-title" className="font-semibold">
                  Modifier la seance
                </h2>
                <p className="text-sm text-[var(--muted)]">
                  {selectedSchedule.startTime} - {selectedSchedule.endTime}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedSchedule(null)}
                aria-label="Fermer"
                className="grid size-9 place-items-center rounded-md border border-[var(--line)] hover:bg-slate-50"
              >
                <X className="size-4" />
              </button>
            </div>

            <div className="p-5">
              <form action={updateScheduleSlot} className="space-y-3">
                <input type="hidden" name="scheduleId" value={selectedSchedule.id} />
                <ScheduleFields classes={classes} schedule={selectedSchedule} />
                <button className="flex h-11 w-full items-center justify-center gap-2 rounded-md bg-[var(--brand-blue)] text-sm font-semibold text-white">
                  <Pencil className="size-4" />
                  Modifier
                </button>
              </form>

              <form action={deleteScheduleSlot} className="mt-3">
                <input type="hidden" name="scheduleId" value={selectedSchedule.id} />
                <ConfirmSubmitButton
                  title="Supprimer cette seance ?"
                  message="Le creneau sera retire du planning actif, mais conserve en base comme historique technique."
                  confirmLabel="Supprimer"
                  className="flex h-11 w-full items-center justify-center gap-2 rounded-md border border-red-200 bg-red-50 text-sm font-semibold text-red-700 hover:bg-red-100"
                >
                  <Trash2 className="size-4" />
                  Supprimer
                </ConfirmSubmitButton>
              </form>
            </div>
          </div>
        </div>
      ) : null}
    </section>
  );
}

function ScheduleFields({
  classes,
  schedule,
}: {
  classes: ClassOption[];
  schedule?: ScheduleOption;
}) {
  return (
    <>
      <label className="mt-4 block text-sm font-medium">
        Classe
        <select
          name="classId"
          defaultValue={schedule?.classId}
          required
          className="mt-1 h-11 w-full rounded-md border border-[var(--line)] bg-white px-3 text-sm"
        >
          {classes.map((classItem) => (
            <option key={classItem.id} value={classItem.id}>
              {classLabel(classItem)}
            </option>
          ))}
        </select>
      </label>

      <label className="mt-3 block text-sm font-medium">
        Jour
        <select
          name="dayOfWeek"
          defaultValue={schedule?.dayOfWeek}
          required
          className="mt-1 h-11 w-full rounded-md border border-[var(--line)] bg-white px-3"
        >
          {weekDays.map((day) => (
            <option key={day.value} value={day.value}>
              {day.label}
            </option>
          ))}
        </select>
      </label>

      <div className="mt-3 grid grid-cols-2 gap-3">
        <label className="text-sm font-medium">
          Debut
          <input
            type="time"
            name="startTime"
            required
            defaultValue={schedule?.startTime}
            className="mt-1 h-11 w-full rounded-md border border-[var(--line)] px-3"
          />
        </label>
        <label className="text-sm font-medium">
          Fin
          <input
            type="time"
            name="endTime"
            required
            defaultValue={schedule?.endTime}
            className="mt-1 h-11 w-full rounded-md border border-[var(--line)] px-3"
          />
        </label>
      </div>

      <label className="mt-3 block text-sm font-medium">
        Salle
        <input
          name="room"
          defaultValue={schedule?.room ?? ""}
          placeholder="Salle optionnelle"
          className="mt-1 h-11 w-full rounded-md border border-[var(--line)] px-3"
        />
      </label>

      <label className="mt-3 block text-sm font-medium">
        Note
        <textarea
          name="notes"
          rows={3}
          defaultValue={schedule?.notes ?? ""}
          placeholder="Note optionnelle"
          className="mt-1 w-full rounded-md border border-[var(--line)] p-3"
        />
      </label>
    </>
  );
}
