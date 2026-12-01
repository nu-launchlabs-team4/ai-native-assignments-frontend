import type { ReactNode } from "react";

import { ReviewPriorityBadge } from "@/features/submissions-review/components/ReviewPriorityBadge";
import { formatDuration } from "@/features/submissions-review/session-time";
import { ReviewPriority, STEP_LABELS, STEP_ORDER } from "@/lib/constants";

import { dueIn } from "../format";
import { type AssignmentOverview, MIN_STUDENTS } from "../types";
import { BarList } from "./BarList";
import { HiddenNote } from "./HiddenNote";

const PERCENT = new Intl.NumberFormat("en-US", { style: "percent", maximumFractionDigits: 0 });
const PRIORITY_ORDER = [ReviewPriority.NEEDS_CONVERSATION, ReviewPriority.WORTH_REVIEWING, ReviewPriority.ROUTINE];

function Card({ title, children, className = "" }: { title: string; children: ReactNode; className?: string }) {
  const id = `overview-${title.toLowerCase().replace(/\W+/g, "-")}`;
  return (
    <section aria-labelledby={id} className={`flex flex-col gap-3 rounded-lg border border-line bg-surface p-4 ${className}`}>
      <h3 id={id} className="text-callout font-semibold">
        {title}
      </h3>
      {children}
    </section>
  );
}

/**
 * How one assignment is going, above its submissions (frontend #102): progress, review
 * priority, time per step and each question. Class-level numbers only; no student is ranked.
 */
export function AssignmentOverviewView({ overview, now }: { overview: AssignmentOverview; now?: number }) {
  const { funnel } = overview;
  const notStarted = funnel.enrolled - funnel.started;
  const hidden = [
    !overview.review_priority && "review priority",
    !overview.median_seconds_per_step && "median time per step",
  ].filter((part): part is string => Boolean(part));

  return (
    <section aria-labelledby="overview-heading" className="flex flex-col gap-4">
      <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
        <h2 id="overview-heading" className="text-title">
          Overview
        </h2>
        <p className="text-callout text-muted">
          {funnel.enrolled === 0
            ? "No students have joined the course yet"
            : `${notStarted} of ${funnel.enrolled} not started`}
          {overview.due_at && ` · due ${dueIn(overview.due_at, now)}`}
        </p>
      </div>

      <HiddenNote parts={hidden} />

      {/* items-start: a short card keeps its height instead of stretching to its neighbour's. */}
      <div className="grid items-start gap-4 md:grid-cols-2">
        <Card title="Progress">
          <BarList
            label="How far students have got"
            bars={[
              { key: "started", label: "Started", value: funnel.started },
              { key: "attempt", label: "Finished the attempt", value: funnel.attempt_done },
              { key: "revised", label: "Revised", value: funnel.revised },
              { key: "submitted", label: "Submitted", value: funnel.submitted },
            ].map((bar) => ({ ...bar, max: funnel.enrolled, valueText: `${bar.value} of ${funnel.enrolled}` }))}
          />
          <p className="text-footnote text-muted">
            Working now:{" "}
            {STEP_ORDER.map((step) => `${STEP_LABELS[step]} ${overview.on_step[step]}`).join(" · ")}
          </p>
          {overview.timing && (
            <p className="text-footnote text-muted">
              Submitted on time: {overview.timing.on_time} · late: {overview.timing.late}
            </p>
          )}
        </Card>

        {overview.review_priority && (
          <Card title="Review priority">
            <ul aria-label="Summaries by review priority" className="flex flex-col gap-2">
              {PRIORITY_ORDER.map((priority) => (
                <li key={priority} className="flex items-center justify-between gap-3 text-callout">
                  <ReviewPriorityBadge priority={priority} />
                  <span className="tabular-nums">{overview.review_priority?.[priority]}</span>
                </li>
              ))}
            </ul>
          </Card>
        )}

        {overview.median_seconds_per_step && (
          <Card title="Median time per step">
            <table className="w-full text-left text-callout">
              <caption className="sr-only">Median time per step</caption>
              <tbody>
                {STEP_ORDER.map((step) => (
                  <tr key={step} className="border-b border-line last:border-0">
                    <th scope="row" className="py-1.5 font-normal">
                      {STEP_LABELS[step]}
                    </th>
                    <td className="py-1.5 text-right tabular-nums">
                      {formatDuration(overview.median_seconds_per_step?.[step] ?? 0)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Card>
        )}

        <Card title="By question">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-callout">
              <caption className="sr-only">Each question across the class</caption>
              <thead>
                <tr className="border-b border-line text-footnote text-muted">
                  <th scope="col" className="py-1.5 font-medium">
                    Question
                  </th>
                  <th scope="col" className="py-1.5 text-right font-medium">
                    Tests passed
                  </th>
                  <th scope="col" className="py-1.5 text-right font-medium">
                    Changed in revision
                  </th>
                  <th scope="col" className="py-1.5 text-right font-medium">
                    Tutor messages
                  </th>
                </tr>
              </thead>
              <tbody>
                {overview.questions.map((question) => (
                  <tr key={question.question_id} className="border-b border-line last:border-0">
                    <th scope="row" className="py-1.5 font-normal">
                      Question {question.position}
                    </th>
                    <td className="py-1.5 text-right tabular-nums">
                      {question.test_pass_rate === null ? <Muted>No tests</Muted> : PERCENT.format(question.test_pass_rate)}
                    </td>
                    <td className="py-1.5 text-right tabular-nums">
                      {question.changed_in_revision === null ? (
                        <Muted>Under {MIN_STUDENTS}</Muted>
                      ) : (
                        PERCENT.format(question.changed_in_revision)
                      )}
                    </td>
                    <td className="py-1.5 text-right tabular-nums">{question.tutor_mentions}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      </div>
    </section>
  );
}

function Muted({ children }: { children: ReactNode }) {
  return <span className="text-muted">{children}</span>;
}
