"use client";

import { useState, useSyncExternalStore } from "react";

import { dueText } from "@/lib/due-date";

// The browser's zone never changes while the page is open, so there's nothing to subscribe to.
const subscribe = () => () => {};
const browserTimeZone = () => Intl.DateTimeFormat().resolvedOptions().timeZone;
// The server and the first browser render agree on UTC; React then re-renders in the local zone.
const serverTimeZone = () => undefined;

/** The viewer's time zone, or undefined (UTC) on the server and the first render. */
export function useBrowserTimeZone(): string | undefined {
  return useSyncExternalStore(subscribe, browserTimeZone, serverTimeZone);
}

interface DueDateProps {
  iso: string;
  /** "stacked" puts how far away it is on its own line; "inline" follows the date with a dot. */
  layout?: "stacked" | "inline";
  /** Leave out "Past due" and "Due in 3 days", such as for work already handed in. */
  hideRelative?: boolean;
  className?: string;
}

/** A due date in the viewer's own time zone, with how far away it is. */
export function DueDate({ iso, layout = "inline", hideRelative = false, className }: DueDateProps) {
  const timeZone = useBrowserTimeZone();
  // Read once: a page left open overnight still says what it said when it opened.
  const [now] = useState(() => new Date());
  const { date, relative, past } = dueText(iso, now, timeZone);

  return (
    <span className={className}>
      <time dateTime={iso}>{date}</time>
      {!hideRelative && (
        <>
          {layout === "inline" ? " · " : <br />}
          <span className={past ? "font-medium text-danger" : "text-muted"}>{relative}</span>
        </>
      )}
    </span>
  );
}
