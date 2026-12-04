import type { ReactNode } from "react";

import { summarizeSessions } from "../session-activity";
import { formatDuration, roughDuration } from "../session-time";
import type { WorkSession } from "../session-types";
import { SessionCard } from "./SessionCard";
import { TimePerStep } from "./TimePerStep";

/** How a student spent their time: the headline numbers, time per step, then each work session. */
export function SessionTimeline({ sessions }: { sessions: readonly WorkSession[] }) {
  if (sessions.length === 0) {
    return (
      <p className="rounded-xl border border-line bg-surface p-5 text-callout text-muted">
        No work sessions yet. They appear here once the student opens the assignment.
      </p>
    );
  }
  const summary = summarizeSessions(sessions);
  const tiles: { label: string; value: ReactNode; detail?: string }[] = [
    { label: "Time working", value: formatDuration(summary.totalSeconds) },
    { label: "Sessions", value: summary.sessions },
    {
      label: "Pastes",
      value: summary.pastes,
      detail: summary.pastes > 0 ? `${summary.pastedCharacters} characters in all` : undefined,
    },
    {
      label: "Left the tab",
      value: summary.timesAway,
      detail: summary.awaySeconds > 0 ? `${roughDuration(summary.awaySeconds)} away` : undefined,
    },
  ];

  return (
    <div className="flex flex-col gap-8">
      <p className="max-w-prose text-callout text-muted">
        <span className="font-semibold text-foreground">Context, not evidence.</span> Pasting or switching tabs is
        common and usually innocent, like copying from notes or checking the question. Use these to start a
        conversation, never to decide that a student did something wrong.
      </p>

      <section aria-labelledby="sessions-glance-heading" className="flex flex-col gap-3">
        <h2 id="sessions-glance-heading" className="text-headline">
          At a glance
        </h2>
        <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {tiles.map((tile) => (
            <div key={tile.label} className="flex flex-col gap-1 rounded-xl border border-line bg-surface px-4 py-3">
              <dt className="text-footnote text-muted">{tile.label}</dt>
              <dd className="text-title tabular-nums">
                {tile.value}
                {tile.detail && <span className="block text-footnote font-normal text-muted">{tile.detail}</span>}
              </dd>
            </div>
          ))}
        </dl>
      </section>

      <section aria-labelledby="time-per-step-heading" className="flex flex-col gap-3">
        <h2 id="time-per-step-heading" className="text-headline">
          Where the time went
        </h2>
        <div className="rounded-xl border border-line bg-surface px-4 py-2 sm:px-5">
          <TimePerStep sessions={sessions} />
        </div>
      </section>

      <section aria-labelledby="sessions-heading" className="flex flex-col gap-3">
        <h2 id="sessions-heading" className="text-headline">
          Sessions
        </h2>
        <p className="text-callout text-muted">
          A session runs from opening the assignment to closing or leaving it. Oldest first.
        </p>
        <ol aria-label="Sessions, oldest first" className="flex flex-col gap-3">
          {sessions.map((session, index) => (
            <li key={session.id}>
              <SessionCard session={session} number={index + 1} />
            </li>
          ))}
        </ol>
      </section>
    </div>
  );
}
