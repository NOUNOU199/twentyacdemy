export function getTodayInputValue(date = new Date()) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

export function parseInputDate(value: string) {
  if (!value) {
    throw new Error("Date obligatoire.");
  }

  return new Date(`${value}T00:00:00.000Z`);
}

export function nextUtcDay(date: Date) {
  const nextDate = new Date(date);
  nextDate.setUTCDate(nextDate.getUTCDate() + 1);

  return nextDate;
}

export function formatDayMonth(value: Date) {
  return new Intl.DateTimeFormat("fr-DZ", {
    day: "2-digit",
    month: "long",
    year: "numeric",
  }).format(value);
}
