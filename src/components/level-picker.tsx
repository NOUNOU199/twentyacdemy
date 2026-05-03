"use client";

import { useMemo, useState } from "react";
import { schoolLevelOptions } from "@/lib/school-levels";

type LevelPickerProps = {
  name: string;
  label?: string;
  defaultValue?: string;
  orderName?: string;
  required?: boolean;
};

export function LevelPicker({
  name,
  label = "Niveau scolaire",
  defaultValue = "",
  orderName,
  required = true,
}: LevelPickerProps) {
  const defaultOption = schoolLevelOptions.find(
    (schoolLevel) => schoolLevel.label.toLowerCase() === defaultValue.toLowerCase(),
  );
  const [selectedLevel, setSelectedLevel] = useState(defaultOption?.label ?? "");
  const [customLevel, setCustomLevel] = useState(defaultOption ? "" : defaultValue);
  const value = selectedLevel === "AUTRE" ? customLevel : selectedLevel || customLevel;
  const selectedOrder = useMemo(() => {
    const option = schoolLevelOptions.find((schoolLevel) => schoolLevel.label === selectedLevel);
    return option?.order ?? "";
  }, [selectedLevel]);
  const groupedLevels = useMemo(
    () =>
      schoolLevelOptions.reduce<Record<string, typeof schoolLevelOptions>>(
        (groups, schoolLevel) => {
          groups[schoolLevel.group] = [...(groups[schoolLevel.group] ?? []), schoolLevel];
          return groups;
        },
        {},
      ),
    [],
  );

  return (
    <div className="space-y-3">
      <input type="hidden" name={name} value={value} required={required} readOnly />
      {orderName ? <input type="hidden" name={orderName} value={selectedOrder} readOnly /> : null}
      <p className="text-sm font-medium">{label}</p>
      <div className="space-y-3 rounded-lg border border-[var(--line)] bg-slate-50 p-3">
        {Object.entries(groupedLevels).map(([group, levels]) => (
          <div key={group}>
            <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-[var(--muted)]">
              {group}
            </p>
            <div className="flex snap-x gap-2 overflow-x-auto pb-1">
              {levels.map((schoolLevel) => {
                const isSelected = selectedLevel === schoolLevel.label;

                return (
                  <button
                    key={schoolLevel.label}
                    type="button"
                    onClick={() => {
                      setSelectedLevel(schoolLevel.label);
                      setCustomLevel("");
                    }}
                    className={`snap-start whitespace-nowrap rounded-full border px-3 py-2 text-sm font-semibold transition ${
                      isSelected
                        ? "border-[var(--brand-blue)] bg-blue-50 text-[var(--brand-blue)]"
                        : "border-slate-200 bg-white text-[var(--foreground)] hover:border-[var(--brand-blue)]"
                    }`}
                    aria-pressed={isSelected}
                  >
                    {schoolLevel.label}
                  </button>
                );
              })}
            </div>
          </div>
        ))}
        <button
          type="button"
          onClick={() => setSelectedLevel("AUTRE")}
          className={`rounded-full border px-3 py-2 text-sm font-semibold ${
            selectedLevel === "AUTRE"
              ? "border-[var(--brand-blue)] bg-blue-50 text-[var(--brand-blue)]"
              : "border-slate-200 bg-white"
          }`}
          aria-pressed={selectedLevel === "AUTRE"}
        >
          Autre niveau
        </button>
      </div>
      <input
        value={customLevel}
        onChange={(event) => {
          setCustomLevel(event.target.value);
          setSelectedLevel("AUTRE");
        }}
        placeholder="Sinon entrer un niveau manuellement"
        className="h-11 w-full rounded-md border border-[var(--line)] px-3"
      />
    </div>
  );
}
