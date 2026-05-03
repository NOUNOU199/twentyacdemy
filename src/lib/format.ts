import { format } from "date-fns";

export function formatDa(value: number | string | { toString(): string }) {
  const amount = Number(value);

  return `${new Intl.NumberFormat("fr-DZ").format(amount)} DA`;
}

export function formatDate(value: Date) {
  return format(value, "dd/MM/yyyy");
}

export function fullName(person: { firstName: string; lastName: string }) {
  return `${person.firstName} ${person.lastName}`;
}
