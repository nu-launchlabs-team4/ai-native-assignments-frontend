/** How a due date reads: the date and time, and how far away it is. */
export interface DueText {
  /** Such as "Tue, Dec 8, 2:59 PM EST". */
  date: string;
  /** "Today", "Tomorrow", "In 3 days" or "Past due". */
  relative: string;
  past: boolean;
}

const DAY_MS = 24 * 60 * 60 * 1000;

/**
 * A due date in the viewer's time zone. "Today" and "tomorrow" count calendar days there, so
 * something due at 9 AM tomorrow is "Due tomorrow" even if it's less than 24 hours away.
 */
export function dueText(dueIso: string, now: Date, timeZone?: string): DueText {
  const due = new Date(dueIso);
  const date = new Intl.DateTimeFormat("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
    timeZone,
    timeZoneName: "short",
  }).format(due);
  if (due.getTime() < now.getTime()) {
    return { date, relative: "Past due", past: true };
  }
  const days = Math.round((calendarDay(due, timeZone) - calendarDay(now, timeZone)) / DAY_MS);
  const relative = days === 0 ? "Today" : days === 1 ? "Tomorrow" : `In ${days} days`;
  return { date, relative, past: false };
}

/** Midnight UTC of the moment's calendar date in the time zone, to count whole days. */
function calendarDay(moment: Date, timeZone?: string): number {
  const [year, month, day] = new Intl.DateTimeFormat("en-CA", { timeZone, year: "numeric", month: "2-digit", day: "2-digit" })
    .format(moment)
    .split("-")
    .map(Number);
  return Date.UTC(year, month - 1, day);
}

/** A due date for a `datetime-local` field, in the browser's own time: "2026-12-08T14:59". */
export function toLocalInput(iso: string | null): string {
  if (!iso) return "";
  const moment = new Date(iso);
  const pad = (value: number) => String(value).padStart(2, "0");
  return `${moment.getFullYear()}-${pad(moment.getMonth() + 1)}-${pad(moment.getDate())}T${pad(moment.getHours())}:${pad(moment.getMinutes())}`;
}

/** A `datetime-local` value, read in the browser's own time, as an ISO time with its zone. */
export function fromLocalInput(value: string): string | null {
  if (!value) return null;
  const moment = new Date(value);
  return Number.isNaN(moment.getTime()) ? null : moment.toISOString();
}
