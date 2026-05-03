export const weekDays = [
  { value: 1, label: "Lundi", shortLabel: "Lun" },
  { value: 2, label: "Mardi", shortLabel: "Mar" },
  { value: 3, label: "Mercredi", shortLabel: "Mer" },
  { value: 4, label: "Jeudi", shortLabel: "Jeu" },
  { value: 5, label: "Vendredi", shortLabel: "Ven" },
  { value: 6, label: "Samedi", shortLabel: "Sam" },
  { value: 7, label: "Dimanche", shortLabel: "Dim" },
];

export function dayLabel(dayOfWeek: number) {
  return weekDays.find((day) => day.value === dayOfWeek)?.label ?? `Jour ${dayOfWeek}`;
}

export function classLabel(classItem: {
  module: { name: string };
  level: { name: string };
  teacher: { firstName: string; lastName: string };
}) {
  return `${classItem.module.name} - ${classItem.level.name} - Pr. ${classItem.teacher.firstName} ${classItem.teacher.lastName}`;
}
