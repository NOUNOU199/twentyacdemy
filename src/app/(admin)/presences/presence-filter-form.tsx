"use client";

import { useRef } from "react";
import { Search } from "lucide-react";

type PresenceClassOption = {
  id: string;
  label: string;
  activeStudents: number;
};

type PresenceFilterFormProps = {
  classes: PresenceClassOption[];
  selectedClassId: string;
  dateValue: string;
};

export function PresenceFilterForm({
  classes,
  selectedClassId,
  dateValue,
}: PresenceFilterFormProps) {
  const formRef = useRef<HTMLFormElement>(null);

  function submitForm() {
    formRef.current?.requestSubmit();
  }

  return (
    <form ref={formRef} className="rounded-lg border border-[var(--line)] bg-white p-5 shadow-sm">
      <div className="grid grid-cols-[1fr_220px_auto] items-end gap-3 max-lg:grid-cols-1">
        <label className="text-sm font-medium">
          Classe
          <select
            name="classId"
            value={selectedClassId}
            onChange={submitForm}
            className="mt-1 h-11 w-full rounded-md border border-[var(--line)] bg-white px-3 text-sm"
          >
            {classes.map((classItem) => (
              <option key={classItem.id} value={classItem.id}>
                {classItem.label} - {classItem.activeStudents} eleves actifs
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
            onChange={submitForm}
            className="mt-1 h-11 w-full rounded-md border border-[var(--line)] px-3"
          />
        </label>
        <button className="flex h-11 items-center justify-center gap-2 rounded-md bg-[var(--brand-navy)] px-4 text-sm font-semibold text-white">
          <Search className="size-4" />
          Afficher
        </button>
      </div>
    </form>
  );
}
