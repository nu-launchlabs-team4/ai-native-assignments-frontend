"use client";

import Link from "next/link";
import { useCallback, useState } from "react";

import { Button } from "@/components/ui/Button";
import { ErrorMessage } from "@/components/ui/ErrorMessage";
import { ReviewPriorityBadge } from "@/features/submissions-review/components/ReviewPriorityBadge";
import { reviewClient } from "@/features/submissions-review/review-client";
import { useReviewData } from "@/features/submissions-review/use-review-data";
import { ApiError } from "@/lib/api";
import { assignmentSetupRoute, assignmentSubmissionsRoute, submissionSummaryRoute } from "@/lib/constants";

import { analyticsClient } from "../analytics-client";
import type {
  AttentionItem,
  DraftAttention,
  DueSoonAttention,
  ReviewAttention,
  SummaryFailedAttention,
} from "../types";

const LINK =
  "font-medium text-foreground underline underline-offset-4 hover:text-brand-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus";
const HOURS = new Intl.RelativeTimeFormat("en-US", { numeric: "auto" });
const MS_PER_HOUR = 60 * 60 * 1000;

/** "in 5 hours", "tomorrow", "in 2 days": how soon an assignment is due. */
export function dueIn(dueAt: string, now: number = Date.now()): string {
  const hours = Math.round((Date.parse(dueAt) - now) / MS_PER_HOUR);
  return Math.abs(hours) < 24 ? HOURS.format(hours, "hour") : HOURS.format(Math.round(hours / 24), "day");
}

/**
 * The top of the professor dashboard: what needs them, most urgent first (backend #87). Review
 * items always show the summary's reasons, never a score. Hidden until the backend has the list.
 */
export function AttentionList() {
  const load = useCallback(() => analyticsClient.attention(), []);
  const { state, reload } = useReviewData(load, "Couldn't load what needs your attention.");
  // Summaries written from here drop off the list without loading it again.
  const [written, setWritten] = useState<ReadonlySet<string>>(new Set());

  // No list from the backend yet (404): leave the section out.
  if (state.kind === "not-found") return null;

  return (
    <section aria-labelledby="attention-heading" className="flex flex-col gap-3 rounded-lg border border-line bg-surface p-4">
      <h2 id="attention-heading" className="text-headline">
        Needs your attention
      </h2>
      {state.kind === "loading" && (
        <>
          <p role="status" className="sr-only">
            Loading what needs your attention…
          </p>
          <div className="h-16 rounded-md bg-line motion-safe:animate-pulse" />
        </>
      )}
      {state.kind === "error" && (
        <div role="alert" className="flex flex-wrap items-center gap-3">
          <ErrorMessage className="text-callout">{state.message}</ErrorMessage>
          <Button variant="tinted" size="small" onClick={reload}>
            Try again
          </Button>
        </div>
      )}
      {state.kind === "ready" && (
        <AttentionItems
          items={state.data.items.filter((item) => !(item.kind === "summary_failed" && written.has(item.submission_id)))}
          onWritten={(id) => setWritten((current) => new Set(current).add(id))}
        />
      )}
    </section>
  );
}

function AttentionItems({ items, onWritten }: { items: AttentionItem[]; onWritten: (submissionId: string) => void }) {
  if (items.length === 0) {
    return <p className="text-callout text-muted">Nothing needs you right now. New submissions show up here when their summaries ask for a look.</p>;
  }
  return (
    <ul className="flex flex-col divide-y divide-line">
      {items.map((item) => (
        <li key={itemKey(item)} className="py-3 first:pt-0 last:pb-0">
          <AttentionRow item={item} onWritten={onWritten} />
        </li>
      ))}
    </ul>
  );
}

function itemKey(item: AttentionItem): string {
  return item.kind === "review" || item.kind === "summary_failed"
    ? `${item.kind}-${item.submission_id}`
    : `${item.kind}-${item.assignment_id}`;
}

function AttentionRow({ item, onWritten }: { item: AttentionItem; onWritten: (submissionId: string) => void }) {
  switch (item.kind) {
    case "review":
      return <ReviewRow item={item} />;
    case "due_soon":
      return <DueSoonRow item={item} />;
    case "draft":
      return <DraftRow item={item} />;
    case "summary_failed":
      return <SummaryFailedRow item={item} onWritten={onWritten} />;
  }
}

function ReviewRow({ item }: { item: ReviewAttention }) {
  return (
    <div className="flex flex-col gap-1">
      <div className="flex flex-wrap items-center gap-2">
        <ReviewPriorityBadge priority={item.review_priority} />
        <Link href={submissionSummaryRoute(item.submission_id)} className={LINK}>
          {item.student_name}
        </Link>
        <span className="text-footnote text-muted">{item.assignment_title}</span>
      </div>
      {item.reasons.length > 0 && (
        <ul aria-label={`Why ${item.student_name}'s work is worth a look`} className="flex list-disc flex-col gap-0.5 pl-5 text-callout text-muted">
          {item.reasons.map((reason) => (
            <li key={reason}>{reason}</li>
          ))}
        </ul>
      )}
    </div>
  );
}

function DueSoonRow({ item }: { item: DueSoonAttention }) {
  return (
    <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
      <Link href={assignmentSubmissionsRoute(item.assignment_id)} className={LINK}>
        {item.assignment_title}
      </Link>
      <span className="text-callout">
        Due {dueIn(item.due_at)}: {item.not_started} of {item.enrolled} students haven&apos;t started
      </span>
      <span className="text-footnote text-muted">{item.course_title}</span>
    </div>
  );
}

function DraftRow({ item }: { item: DraftAttention }) {
  return (
    <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
      <Link href={assignmentSetupRoute(item.assignment_id)} className={LINK}>
        {item.assignment_title}
      </Link>
      <span className="text-callout">Still a draft, so students can&apos;t see it yet</span>
      <span className="text-footnote text-muted">{item.course_title}</span>
    </div>
  );
}

function SummaryFailedRow({ item, onWritten }: { item: SummaryFailedAttention; onWritten: (submissionId: string) => void }) {
  const [writing, setWriting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function write() {
    setWriting(true);
    setError(null);
    try {
      await reviewClient.writeSummary(item.submission_id);
      onWritten(item.submission_id);
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : "Couldn't write the summary. Try again later.");
      setWriting(false);
    }
  }

  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
        <Link href={submissionSummaryRoute(item.submission_id)} className={LINK}>
          {item.student_name}
        </Link>
        <span className="text-callout">The reasoning summary couldn&apos;t be written</span>
        <span className="text-footnote text-muted">{item.assignment_title}</span>
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <Button variant="tinted" size="small" onClick={write} disabled={writing}>
          {writing ? "Writing…" : "Write the summary now"}
        </Button>
        {error && (
          <ErrorMessage role="alert" className="text-callout">
            {error}
          </ErrorMessage>
        )}
      </div>
    </div>
  );
}
