import { ChatRole, type EvaluationVerdict, Step, STEP_ORDER } from "@/lib/constants";

import { type TrailEntry, TrailEntryKind } from "./types";

export type ChatTrailEntry = Extract<TrailEntry, { kind: "chat" }>;
export type InterviewTrailEntry = Extract<TrailEntry, { kind: "interview" }>;
export type WorkTrailEntry = Exclude<TrailEntry, ChatTrailEntry | InterviewTrailEntry>;

/**
 * A run of chat messages shown as one conversation, a run of interview answers shown as one
 * numbered list, or one piece of the student's work.
 */
export type TrailBlock =
  | { type: "conversation"; id: string; messages: ChatTrailEntry[] }
  | { type: "interview"; id: string; answers: InterviewTrailEntry[] }
  | { type: "work"; id: string; entry: WorkTrailEntry };

/** One of the five steps, with what happened in it, oldest first. */
export interface TrailStep {
  step: Step;
  blocks: TrailBlock[];
}

/** The step an entry belongs to. Chat messages carry their own; the rest follow from their kind. */
export function stepOf(entry: TrailEntry): Step {
  switch (entry.kind) {
    case TrailEntryKind.CHAT:
      return entry.step;
    case TrailEntryKind.ATTEMPT:
      return Step.ATTEMPT;
    case TrailEntryKind.EVALUATION:
      return Step.EVALUATE;
    case TrailEntryKind.REVISION:
      return Step.REVISE;
    case TrailEntryKind.INTERVIEW:
    case TrailEntryKind.DECLARATION:
      return Step.EXPLAIN;
  }
}

/**
 * The trail as the five steps, each with its entries in order. Back-to-back chat messages in a
 * step become one conversation, so the professor reads them like a chat, not as separate cards;
 * back-to-back interview answers become one list.
 */
export function groupTrail(entries: readonly TrailEntry[]): TrailStep[] {
  const steps = STEP_ORDER.map((step): TrailStep => ({ step, blocks: [] }));
  for (const entry of entries) {
    const { blocks } = steps[STEP_ORDER.indexOf(stepOf(entry))];
    const last = blocks.at(-1);
    if (entry.kind === TrailEntryKind.CHAT) {
      if (last?.type === "conversation") last.messages.push(entry);
      else blocks.push({ type: "conversation", id: entry.id, messages: [entry] });
    } else if (entry.kind === TrailEntryKind.INTERVIEW) {
      if (last?.type === "interview") last.answers.push(entry);
      else blocks.push({ type: "interview", id: entry.id, answers: [entry] });
    } else {
      blocks.push({ type: "work", id: entry.id, entry });
    }
  }
  return steps;
}

/** The trail's headline numbers, for the summary at the top. Null where the student hasn't got there. */
export interface TrailSummary {
  confidence: number | null;
  questionsToTutor: number;
  verdict: EvaluationVerdict | null;
  questionsRevised: number | null;
  interviewAnswers: number;
  startedAt: string | null;
  lastAt: string | null;
}

export function summarizeTrail(entries: readonly TrailEntry[]): TrailSummary {
  const find = <K extends TrailEntry["kind"]>(kind: K) =>
    entries.find((entry): entry is Extract<TrailEntry, { kind: K }> => entry.kind === kind);
  const revision = find(TrailEntryKind.REVISION);
  return {
    confidence: find(TrailEntryKind.ATTEMPT)?.confidence ?? null,
    questionsToTutor: entries.filter((entry) => entry.kind === TrailEntryKind.CHAT && entry.role === ChatRole.STUDENT)
      .length,
    verdict: find(TrailEntryKind.EVALUATION)?.verdict ?? null,
    questionsRevised: revision ? revision.answers.filter((answer) => answer.before !== answer.after).length : null,
    interviewAnswers: entries.filter((entry) => entry.kind === TrailEntryKind.INTERVIEW).length,
    startedAt: entries[0]?.created_at ?? null,
    lastAt: entries.at(-1)?.created_at ?? null,
  };
}

/** "5 min", "1 h 20 min" or "under a minute": how long from the first entry to the last. */
export function spanLabel(startIso: string, endIso: string): string {
  const minutes = Math.round((Date.parse(endIso) - Date.parse(startIso)) / 60_000);
  if (minutes < 1) return "under a minute";
  if (minutes < 60) return `${minutes} min`;
  const hours = Math.floor(minutes / 60);
  return minutes % 60 === 0 ? `${hours} h` : `${hours} h ${minutes % 60} min`;
}
