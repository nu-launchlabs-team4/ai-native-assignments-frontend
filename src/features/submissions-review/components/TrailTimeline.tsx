import type { ReactNode } from "react";

import { EVALUATION_VERDICT_LABELS, Step, STEP_LABELS, STEP_ORDER } from "@/lib/constants";

import { groupTrail, spanLabel, summarizeTrail, type TrailBlock, type TrailStep } from "../trail";
import type { TrailEntry } from "../types";
import { LocalTime } from "./LocalTime";
import { TrailConversation } from "./TrailConversation";
import { TrailEntryView, TrailInterview } from "./TrailEntryView";

// What each step asks of the student, in plain words, so the trail reads without knowing the app.
const STEP_MEANING: Record<Step, string> = {
  [Step.ATTEMPT]:
    "The student answers on their own. Until they hand in the attempt, the AI tutor can only explain what a question asks.",
  [Step.FEEDBACK]: "The AI tutor gives feedback on the attempt, and the student can ask it questions.",
  [Step.EVALUATE]: "The student decides whether the tutor's feedback was right, and backs it with a test case.",
  [Step.REVISE]: "The student improves their answers with what they learned.",
  [Step.EXPLAIN]: "The student answers follow-up questions about their own work and says what the AI contributed.",
};

const stepId = (step: Step) => `trail-step-${step}`;

/** Everything the student and the AI did, as the five steps, with the headline numbers on top. */
export function TrailTimeline({ entries }: { entries: readonly TrailEntry[] }) {
  if (entries.length === 0) {
    return (
      <p className="rounded-xl border border-line bg-surface p-5 text-callout text-muted">
        No work saved yet. The trail fills in as the student works through the five steps.
      </p>
    );
  }
  const steps = groupTrail(entries);

  return (
    <div className="flex flex-col gap-8">
      <TrailSummaryView entries={entries} />
      <div className="grid gap-8 lg:grid-cols-[13rem_minmax(0,1fr)]">
        <StepMenu steps={steps} />
        <ol aria-label="The five steps" className="flex min-w-0 flex-col gap-10">
          {steps.map((step) => (
            <li key={step.step}>
              <StepSection step={step} />
            </li>
          ))}
        </ol>
      </div>
    </div>
  );
}

/** Six numbers to read before the detail: how sure they were, how they used the tutor, and how far they got. */
function TrailSummaryView({ entries }: { entries: readonly TrailEntry[] }) {
  const summary = summarizeTrail(entries);
  const tiles: { label: string; value: ReactNode }[] = [
    {
      label: "Confidence before feedback",
      value: summary.confidence === null ? "Not yet" : `${summary.confidence} of 5`,
    },
    { label: "Questions to the AI tutor", value: summary.questionsToTutor },
    {
      label: "Their verdict on the feedback",
      value: summary.verdict === null ? "Not yet" : EVALUATION_VERDICT_LABELS[summary.verdict],
    },
    { label: "Answers revised", value: summary.questionsRevised ?? "Not yet" },
    { label: "Interview questions answered", value: summary.interviewAnswers },
    {
      label: "Time in the trail",
      value:
        summary.startedAt && summary.lastAt ? (
          <>
            {spanLabel(summary.startedAt, summary.lastAt)}
            <span className="block text-footnote font-normal text-muted">
              from <LocalTime iso={summary.startedAt} />
            </span>
          </>
        ) : (
          "Not yet"
        ),
    },
  ];

  return (
    <section aria-labelledby="trail-summary-heading" className="flex flex-col gap-3">
      <h2 id="trail-summary-heading" className="text-headline">
        At a glance
      </h2>
      <dl className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {tiles.map((tile) => (
          <div key={tile.label} className="flex flex-col gap-1 rounded-xl border border-line bg-surface px-4 py-3">
            <dt className="text-footnote text-muted">{tile.label}</dt>
            <dd className="text-title tabular-nums">{tile.value}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

/** The five steps as links down the page, each saying how much happened in it. */
function StepMenu({ steps }: { steps: readonly TrailStep[] }) {
  return (
    <nav aria-label="Jump to a step" className="lg:sticky lg:top-8 lg:self-start">
      <ol className="flex gap-2 overflow-x-auto lg:flex-col lg:gap-1">
        {steps.map(({ step, blocks }, index) => {
          const reached = blocks.length > 0;
          const count = blocks.reduce(
            (sum, block) =>
              sum + (block.type === "conversation" ? block.messages.length : block.type === "interview" ? block.answers.length : 1),
            0,
          );
          return (
            <li key={step} className="shrink-0">
              <a
                href={`#${stepId(step)}`}
                className="flex items-center gap-3 rounded-lg px-2 py-1.5 text-callout hover:bg-fill focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus pointer-coarse:min-h-11"
              >
                <StepNumber index={index} reached={reached} />
                <span className="flex flex-col">
                  <span className={reached ? "font-medium" : "text-muted"}>{STEP_LABELS[step]}</span>
                  <span className="hidden text-caption text-muted lg:block">{reached ? `${count} ${count === 1 ? "entry" : "entries"}` : "Not reached"}</span>
                </span>
              </a>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}

function StepNumber({ index, reached }: { index: number; reached: boolean }) {
  return (
    <span
      aria-hidden="true"
      className={`flex size-7 shrink-0 items-center justify-center rounded-full text-footnote font-semibold ${reached ? "bg-brand text-brand-foreground" : "border border-line text-muted"}`}
    >
      {index + 1}
    </span>
  );
}

/** One step: its number and name, what it means, then what happened in it. */
function StepSection({ step: { step, blocks } }: { step: TrailStep }) {
  const index = STEP_ORDER.indexOf(step);
  const headingId = `${stepId(step)}-heading`;

  return (
    <section id={stepId(step)} aria-labelledby={headingId} className="flex scroll-mt-6 flex-col gap-4">
      <div className="flex items-start gap-3">
        <StepNumber index={index} reached={blocks.length > 0} />
        <div className="flex flex-col gap-0.5">
          <h2 id={headingId} className="text-title">
            {STEP_LABELS[step]}
          </h2>
          <p className="max-w-prose text-callout text-muted">{STEP_MEANING[step]}</p>
        </div>
      </div>
      {/* A rail down the left joins what happened in the step, like a timeline. */}
      <div className="flex flex-col gap-3 border-l-2 border-line pl-4 sm:ml-3.5 sm:pl-6">
        {blocks.length === 0 ? (
          <p className="text-callout text-muted">The student hasn&apos;t reached this step.</p>
        ) : (
          blocks.map((block) => <Block key={block.id} block={block} step={step} />)
        )}
      </div>
    </section>
  );
}

function Block({ block, step }: { block: TrailBlock; step: Step }) {
  switch (block.type) {
    case "conversation":
      return <TrailConversation messages={block.messages} beforeAttempt={step === Step.ATTEMPT} />;
    case "interview":
      return <TrailInterview answers={block.answers} />;
    case "work":
      return <TrailEntryView entry={block.entry} />;
  }
}
