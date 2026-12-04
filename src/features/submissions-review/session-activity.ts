import { type Step, STEP_ORDER } from "@/lib/constants";

import { secondsBetween, sessionSeconds } from "./session-time";
import { type ActivityEvent, ActivityEventType, pastedCharacters, type WorkSession } from "./session-types";

/** One paste: when, in which step and how much. */
export interface Paste {
  id: string;
  created_at: string;
  step: Step;
  characters: number;
}

/** One time the student left the tab, and how long until they came back (null if they didn't). */
export interface Away {
  id: string;
  created_at: string;
  step: Step;
  seconds: number | null;
}

/** A session's signals, summed up instead of listed event by event. */
export interface SessionActivity {
  pastes: Paste[];
  away: Away[];
  /** Total seconds away from the tab, counting only the times they came back. */
  awaySeconds: number;
  /** How many times they left the tab in each step, in step order, leaving out steps with none. */
  awayByStep: { step: Step; count: number }[];
  snapshots: number;
}

/** Sums up one session's events: each paste, each time away from the tab (joined with its return), and snapshots. */
export function sessionActivity(events: readonly ActivityEvent[]): SessionActivity {
  const pastes: Paste[] = [];
  const away: Away[] = [];
  let open: Away | null = null;
  let snapshots = 0;
  for (const event of events) {
    switch (event.type) {
      case ActivityEventType.PASTE:
        pastes.push({ id: event.id, created_at: event.created_at, step: event.step, characters: pastedCharacters(event) });
        break;
      case ActivityEventType.TAB_LEAVE:
        open = { id: event.id, created_at: event.created_at, step: event.step, seconds: null };
        away.push(open);
        break;
      case ActivityEventType.TAB_RETURN:
        if (open) open.seconds = secondsBetween(open.created_at, event.created_at);
        open = null;
        break;
      case ActivityEventType.SNAPSHOT:
        snapshots += 1;
        break;
    }
  }
  const awayByStep = STEP_ORDER.map((step) => ({ step, count: away.filter((item) => item.step === step).length })).filter(
    (row) => row.count > 0,
  );
  return {
    pastes,
    away,
    awaySeconds: away.reduce((sum, item) => sum + (item.seconds ?? 0), 0),
    awayByStep,
    snapshots,
  };
}

/** The whole submission's headline numbers, across every session. */
export interface SessionsSummary {
  sessions: number;
  totalSeconds: number;
  pastes: number;
  pastedCharacters: number;
  timesAway: number;
  awaySeconds: number;
}

export function summarizeSessions(sessions: readonly WorkSession[]): SessionsSummary {
  const activity = sessions.map((session) => sessionActivity(session.events));
  return {
    sessions: sessions.length,
    totalSeconds: sessions.reduce((sum, session) => sum + sessionSeconds(session), 0),
    pastes: activity.reduce((sum, item) => sum + item.pastes.length, 0),
    pastedCharacters: activity.reduce(
      (sum, item) => sum + item.pastes.reduce((characters, paste) => characters + paste.characters, 0),
      0,
    ),
    timesAway: activity.reduce((sum, item) => sum + item.away.length, 0),
    awaySeconds: activity.reduce((sum, item) => sum + item.awaySeconds, 0),
  };
}
