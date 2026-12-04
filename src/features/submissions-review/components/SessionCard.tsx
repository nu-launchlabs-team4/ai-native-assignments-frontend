import type { ReactNode } from "react";

import { STEP_LABELS, STEP_ORDER } from "@/lib/constants";

import { type SessionActivity, sessionActivity } from "../session-activity";
import { formatDuration, roughDuration, secondsBetween, sessionSeconds } from "../session-time";
import type { WorkSession } from "../session-types";
import { LocalTime } from "./LocalTime";

const plural = (count: number, one: string, many = `${one}s`) => `${count} ${count === 1 ? one : many}`;

/** One work session: when it ran, which steps it covered, and its signals summed up rather than logged. */
export function SessionCard({ session, number }: { session: WorkSession; number: number }) {
  const headingId = `session-${session.id}`;
  const seconds = sessionSeconds(session);
  const duration = session.ended_at ? formatDuration(seconds) : `Still open, ${formatDuration(seconds)} so far`;
  const activity = sessionActivity(session.events);
  const quiet = activity.pastes.length === 0 && activity.away.length === 0 && activity.snapshots === 0;

  return (
    <article aria-labelledby={headingId} className="flex flex-col gap-4 rounded-xl border border-line bg-surface p-4 sm:p-5">
      <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
        <h3 id={headingId} className="text-headline">
          Session {number}
        </h3>
        <p className="text-footnote text-muted">
          <LocalTime iso={session.started_at} /> · {duration}
        </p>
      </div>

      {quiet ? (
        <p className="text-callout text-muted">Opened briefly. Nothing was pasted, saved or switched away from.</p>
      ) : (
        <>
          <ul aria-label={`Steps in session ${number}`} className="flex flex-wrap gap-2 text-footnote">
            {session.segments.map((segment) => (
              <li key={segment.started_at} className="flex items-center gap-1.5 rounded-full bg-fill py-0.5 pl-1 pr-2.5">
                <span
                  aria-hidden="true"
                  className="flex size-5 items-center justify-center rounded-full bg-brand text-caption font-semibold text-brand-foreground"
                >
                  {STEP_ORDER.indexOf(segment.step) + 1}
                </span>
                {STEP_LABELS[segment.step]} {formatDuration(secondsBetween(segment.started_at, segment.ended_at))}
              </li>
            ))}
          </ul>
          <dl className="grid gap-x-6 gap-y-3 text-callout sm:grid-cols-[9rem_minmax(0,1fr)]">
            <Row label="Pasted">
              <Pastes activity={activity} />
            </Row>
            <Row label="Left the tab">
              <TimesAway activity={activity} number={number} />
            </Row>
            <Row label="Answers saved">
              {activity.snapshots === 0 ? (
                <span className="text-muted">No snapshots</span>
              ) : (
                `${plural(activity.snapshots, "snapshot")} of the answers`
              )}
            </Row>
          </dl>
        </>
      )}
    </article>
  );
}

function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <>
      <dt className="font-medium text-muted">{label}</dt>
      <dd className="min-w-0">{children}</dd>
    </>
  );
}

/** Each paste on its own line: pastes are the signal a professor most often asks about. */
function Pastes({ activity }: { activity: SessionActivity }) {
  if (activity.pastes.length === 0) return <span className="text-muted">Nothing</span>;
  return (
    <ul className="flex flex-col gap-1">
      {activity.pastes.map((paste) => (
        <li key={paste.id}>
          <span className="font-medium">{plural(paste.characters, "character")}</span>
          <span className="text-muted">
            {" "}
            in {STEP_LABELS[paste.step]} · <LocalTime iso={paste.created_at} show="time" />
          </span>
        </li>
      ))}
    </ul>
  );
}

/** Tab switches as one line (how often, for how long, in which steps), with each one a click away. */
function TimesAway({ activity, number }: { activity: SessionActivity; number: number }) {
  if (activity.away.length === 0) return <span className="text-muted">Never</span>;
  return (
    <div className="flex flex-col gap-1">
      <p>
        <span className="font-medium">{plural(activity.away.length, "time")}</span>
        {activity.awaySeconds > 0 && <>, {roughDuration(activity.awaySeconds)} away in all</>}
      </p>
      <p className="text-footnote text-muted">
        {activity.awayByStep.map(({ step, count }) => `${STEP_LABELS[step]} ${count}`).join(" · ")}
      </p>
      <details className="text-footnote">
        <summary className="cursor-pointer rounded-sm text-foreground underline underline-offset-4 hover:text-brand-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus">
          Show each time
        </summary>
        <ol aria-label={`Times away in session ${number}`} className="mt-2 flex flex-col gap-1">
          {activity.away.map((item) => (
            <li key={item.id} className="flex flex-wrap gap-x-2">
              <LocalTime iso={item.created_at} show="time" className="text-muted" />
              <span className="text-muted">{STEP_LABELS[item.step]}</span>
              <span>{item.seconds === null ? "didn't come back this session" : `away ${formatDuration(item.seconds)}`}</span>
            </li>
          ))}
        </ol>
      </details>
    </div>
  );
}
