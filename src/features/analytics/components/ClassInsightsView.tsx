import Link from "next/link";
import type { ReactNode } from "react";

import { ReviewPriorityBadge } from "@/features/submissions-review/components/ReviewPriorityBadge";
import { SUGGESTION_JUDGMENT_LABELS, SuggestionJudgment } from "@/features/submissions-review/types";
import {
  EVALUATION_VERDICT_LABELS,
  EvaluationVerdict,
  REVIEW_PRIORITY_LABELS,
  ReviewPriority,
  submissionSummaryRoute,
} from "@/lib/constants";

import type { AIUse, ClassInsights, ConfidenceRow, Misconception } from "../types";
import { BarList } from "./BarList";
import { HiddenNote } from "./HiddenNote";

const PRIORITY_ORDER = [ReviewPriority.ROUTINE, ReviewPriority.WORTH_REVIEWING, ReviewPriority.NEEDS_CONVERSATION];
const LINK =
  "text-foreground underline underline-offset-4 hover:text-brand-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus";

function Card({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  return (
    <section aria-labelledby={id} className="flex flex-col gap-3 rounded-lg border border-line bg-surface p-4">
      <h3 id={id} className="text-callout font-semibold">
        {title}
      </h3>
      {children}
    </section>
  );
}

/**
 * What the class's reasoning summaries add up to (frontend #102): shared misconceptions, how the
 * class uses the AI, and confidence against review priority. Class-level only: no student is named
 * or ranked, and each misconception links to the summaries behind it for the professor to read.
 */
export function ClassInsightsView({ insights }: { insights: ClassInsights }) {
  const hidden = [
    !insights.misconceptions && "common misconceptions",
    !insights.confidence && "confidence against review priority",
    !insights.ai_use && "how the class uses the AI",
  ].filter((part): part is string => Boolean(part));

  return (
    <section aria-labelledby="insights-heading" className="flex flex-col gap-4">
      <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
        <h2 id="insights-heading" className="text-title">
          Class insights
        </h2>
        <p className="text-callout text-muted">
          From {insights.students} reasoning {insights.students === 1 ? "summary" : "summaries"}
        </p>
      </div>
      <HiddenNote parts={hidden} />
      {hidden.length < 3 && (
        <div className="grid items-start gap-4 md:grid-cols-2">
          {insights.misconceptions && (
            <Card id="insights-misconceptions" title="Common misconceptions">
              <Misconceptions items={insights.misconceptions} />
            </Card>
          )}
          {insights.confidence && (
            <Card id="insights-confidence" title="Confidence and review priority">
              <ConfidenceTable rows={insights.confidence} />
            </Card>
          )}
          {insights.ai_use && (
            <div className="md:col-span-2">
              <Card id="insights-ai" title="How the class uses the AI">
                <AIUseView use={insights.ai_use} />
              </Card>
            </div>
          )}
        </div>
      )}
    </section>
  );
}

function Misconceptions({ items }: { items: Misconception[] }) {
  if (items.length === 0) {
    return <p className="text-callout text-muted">No misconception came up in more than one summary.</p>;
  }
  return (
    <ul className="flex flex-col gap-3">
      {items.map((item) => (
        <li key={item.label} className="flex flex-col gap-1 text-callout">
          <p>
            <span className="font-semibold tabular-nums">
              {item.count} of {item.of}
            </span>{" "}
            {item.label.charAt(0).toLowerCase() + item.label.slice(1)}
          </p>
          {item.submission_ids.length > 0 && (
            <details className="text-footnote">
              <summary className="cursor-pointer text-muted hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus">
                Read the {item.submission_ids.length === 1 ? "summary" : `${item.submission_ids.length} summaries`} behind it
              </summary>
              <ul className="mt-1 flex flex-wrap gap-x-3 gap-y-1 pl-4">
                {item.submission_ids.map((id, index) => (
                  <li key={id}>
                    <Link href={submissionSummaryRoute(id)} className={LINK}>
                      Summary {index + 1}
                    </Link>
                  </li>
                ))}
              </ul>
            </details>
          )}
        </li>
      ))}
    </ul>
  );
}

function ConfidenceTable({ rows }: { rows: ConfidenceRow[] }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-left text-callout">
        <caption className="sr-only">Students at each confidence level, by the review priority their summary got</caption>
        <thead>
          <tr className="border-b border-line text-footnote text-muted">
            <th scope="col" className="py-1.5 font-medium">
              Confidence
            </th>
            {PRIORITY_ORDER.map((priority) => (
              <th key={priority} scope="col" className="py-1.5 text-right font-medium">
                <span className="sr-only">{REVIEW_PRIORITY_LABELS[priority]}</span>
                <span aria-hidden="true" className="inline-block">
                  <ReviewPriorityBadge priority={priority} />
                </span>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.confidence} className="border-b border-line last:border-0">
              <th scope="row" className="py-1.5 font-normal">
                {row.confidence} of 5
              </th>
              {PRIORITY_ORDER.map((priority) => (
                <td key={priority} className="py-1.5 text-right tabular-nums">
                  {row.priority[priority]}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      <p className="mt-2 text-footnote text-muted">
        Students rate their confidence before the tutor opens. A pointer for conversations, never a grade.
      </p>
    </div>
  );
}

function AIUseView({ use }: { use: AIUse }) {
  const suggestionTotal = use.suggestions.accepted + use.suggestions.changed + use.suggestions.rejected;
  const verdictTotal = Object.values(use.verdicts).reduce((sum, count) => sum + count, 0);
  const students = use.messages_per_student.reduce((sum, bucket) => sum + bucket.students, 0);

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-2">
        <h4 className="text-footnote font-medium text-muted">The tutor&apos;s suggestions</h4>
        <BarList
          label="What students did with the tutor's suggestions"
          bars={[SuggestionJudgment.ACCEPTED, SuggestionJudgment.CHANGED, SuggestionJudgment.REJECTED].map((judgment) => ({
            key: judgment,
            label: SUGGESTION_JUDGMENT_LABELS[judgment],
            value: use.suggestions[judgment],
            max: suggestionTotal,
            valueText: `${use.suggestions[judgment]} of ${suggestionTotal}`,
          }))}
        />
      </div>
      <div className="flex flex-col gap-2">
        <h4 className="text-footnote font-medium text-muted">Whether students agreed with its feedback</h4>
        <BarList
          label="Whether students agreed with the tutor's feedback"
          bars={[EvaluationVerdict.CORRECT, EvaluationVerdict.PARTLY_CORRECT, EvaluationVerdict.INCORRECT].map((verdict) => ({
            key: verdict,
            label: EVALUATION_VERDICT_LABELS[verdict],
            value: use.verdicts[verdict],
            max: verdictTotal,
            valueText: `${use.verdicts[verdict]} of ${verdictTotal}`,
          }))}
        />
      </div>
      <div className="flex flex-col gap-2">
        <h4 className="text-footnote font-medium text-muted">Tutor messages per student</h4>
        <BarList
          label="Students by how many tutor messages they sent"
          bars={use.messages_per_student.map((bucket) => ({
            key: bucket.label,
            label: `${bucket.label} messages`,
            value: bucket.students,
            max: students,
            valueText: `${bucket.students} ${bucket.students === 1 ? "student" : "students"}`,
          }))}
        />
      </div>
    </div>
  );
}
