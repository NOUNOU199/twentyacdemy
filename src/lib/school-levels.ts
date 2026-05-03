export type SchoolLevelOption = {
  label: string;
  group: "Primaire" | "CEM" | "Lycee";
  order: number;
};

export const schoolLevelOptions: SchoolLevelOption[] = [
  { label: "1 AP", group: "Primaire", order: 101 },
  { label: "2 AP", group: "Primaire", order: 102 },
  { label: "3 AP", group: "Primaire", order: 103 },
  { label: "4 AP", group: "Primaire", order: 104 },
  { label: "5 AP", group: "Primaire", order: 105 },
  { label: "1 AM", group: "CEM", order: 201 },
  { label: "2 AM", group: "CEM", order: 202 },
  { label: "3 AM", group: "CEM", order: 203 },
  { label: "4 AM", group: "CEM", order: 204 },
  { label: "1ere lycee", group: "Lycee", order: 301 },
  { label: "2eme lycee", group: "Lycee", order: 302 },
  { label: "3eme lycee (BAC)", group: "Lycee", order: 303 },
];

export function normalizeSchoolLevel(value: string) {
  return value.trim().replace(/\s+/g, " ");
}

export function resolveSchoolLevelOrder(value: string, fallback = 999) {
  const normalizedValue = normalizeSchoolLevel(value).toLowerCase();
  const option = schoolLevelOptions.find(
    (schoolLevel) => schoolLevel.label.toLowerCase() === normalizedValue,
  );

  return option?.order ?? fallback;
}
