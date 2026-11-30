const HOURS = new Intl.RelativeTimeFormat("en-US", { numeric: "auto" });
const MS_PER_HOUR = 60 * 60 * 1000;

/** "in 5 hours", "tomorrow", "in 2 days": how soon an assignment is due. */
export function dueIn(dueAt: string, now: number = Date.now()): string {
  const hours = Math.round((Date.parse(dueAt) - now) / MS_PER_HOUR);
  return Math.abs(hours) < 24 ? HOURS.format(hours, "hour") : HOURS.format(Math.round(hours / 24), "day");
}
