"use client";

import { useBrowserTimeZone } from "@/components/DueDate";

interface DateTileProps {
  iso: string;
  /** Red, for something due soon. */
  highlight?: boolean;
}

/**
 * The month and day of a date, big enough to scan down a list, in the viewer's time zone.
 * Hidden from screen readers: the row beside it says the full date.
 */
export function DateTile({ iso, highlight = false }: DateTileProps) {
  const timeZone = useBrowserTimeZone();
  const date = new Date(iso);
  const month = new Intl.DateTimeFormat("en-US", { month: "short", timeZone }).format(date);
  const day = new Intl.DateTimeFormat("en-US", { day: "numeric", timeZone }).format(date);

  return (
    <span
      aria-hidden
      className={`relative flex w-14 shrink-0 flex-col items-center rounded-md border py-1 ${highlight ? "border-brand-text bg-brand-soft" : "border-line bg-surface"}`}
    >
      <span className={`text-caption font-semibold uppercase ${highlight ? "text-brand-text" : "text-muted"}`}>{month}</span>
      <span className="font-serif text-title">{day}</span>
    </span>
  );
}
