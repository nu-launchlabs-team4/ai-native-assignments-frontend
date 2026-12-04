import { describe, expect, it } from "vitest";

import { Step } from "@/lib/constants";

import { getMockSessions } from "./mock-sessions";
import { sessionActivity, summarizeSessions } from "./session-activity";
import { ActivityEventType } from "./session-types";

const sessions = (id: string) => getMockSessions(id)?.sessions ?? [];

describe("sessionActivity", () => {
  it("lists each paste, joins each time away with its return, and counts snapshots", () => {
    const [session] = sessions("sub-2");
    const activity = sessionActivity(session.events);

    expect(activity.pastes).toEqual([{ id: "e13", created_at: "2026-11-21T01:33:30Z", step: Step.ATTEMPT, characters: 610 }]);
    expect(activity.away.map((item) => [item.step, item.seconds])).toEqual([
      [Step.ATTEMPT, 120],
      [Step.REVISE, 480],
    ]);
    expect(activity.awaySeconds).toBe(600);
    expect(activity.awayByStep).toEqual([
      { step: Step.ATTEMPT, count: 1 },
      { step: Step.REVISE, count: 1 },
    ]);
    expect(activity.snapshots).toBe(4);
  });

  it("leaves the time unknown when the student never came back to the tab", () => {
    const leave = { id: "x", type: ActivityEventType.TAB_LEAVE, step: Step.ATTEMPT, created_at: "2026-11-21T01:31:00Z", detail: null, question_id: null };

    const activity = sessionActivity([leave]);

    expect(activity.away).toEqual([{ id: "x", created_at: "2026-11-21T01:31:00Z", step: Step.ATTEMPT, seconds: null }]);
    expect(activity.awaySeconds).toBe(0);
  });
});

describe("summarizeSessions", () => {
  it("adds every session up", () => {
    expect(summarizeSessions(sessions("sub-1"))).toEqual({
      sessions: 2,
      totalSeconds: 90 * 60,
      pastes: 1,
      pastedCharacters: 42,
      timesAway: 1,
      awaySeconds: 180,
    });
  });
});
