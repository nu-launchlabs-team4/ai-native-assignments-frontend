"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";

import { Button } from "@/components/ui/Button";
import { studentMaterialsClient } from "@/features/materials/materials-client";
import { MOCK_ASSIGNMENT_ID } from "@/features/workspace/mock-assignment";
import { ApiError } from "@/lib/api";
import type { StudentAssignmentOut, StudentCourseOut } from "@/lib/api-types";
import { STEP_LABELS, STEP_ORDER, Step, studentAssignmentRoute, SubmissionStatus } from "@/lib/constants";

import { splitByProgress } from "../progress";
import { joinCourse, loadStudentAssignments } from "../student-client";
import { JoinCourseForm } from "./JoinCourseForm";
import { StudentAssignmentList } from "./StudentAssignmentList";
import { UpNextCard } from "./UpNextCard";
import { YourCourses } from "./YourCourses";

type LoadState =
  | { kind: "loading" }
  // `now` is when the list loaded: what's due within a week is decided then.
  | { kind: "ready"; assignments: StudentAssignmentOut[]; now: number }
  | { kind: "error"; message: string };

const FALLBACK_ERROR = "Couldn't load your assignments.";

// What each step asks of the student, for the guide beside the list.
const STEP_HINTS: Record<Step, string> = {
  [Step.ATTEMPT]: "Answer on your own first.",
  [Step.FEEDBACK]: "The AI tutor points you to what to look at.",
  [Step.EVALUATE]: "Decide whether its feedback is right.",
  [Step.REVISE]: "Improve your answers.",
  [Step.EXPLAIN]: "Show how you got there.",
};

const LINK =
  "text-foreground underline underline-offset-4 hover:text-brand-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus";

// Loaded in the browser: server-side calls can't send the session cookie yet (#3).
/**
 * The student's home: what to work on next, everything still to do (soonest due first), what's
 * handed in, and, beside it, joining a course and how the five steps go.
 */
export function StudentHome() {
  const [state, setState] = useState<LoadState>({ kind: "loading" });

  const load = useCallback(async (): Promise<LoadState> => {
    try {
      // Read here, in the effect, not while rendering: Cache Components would prerender it.
      return { kind: "ready", assignments: await loadStudentAssignments(), now: Date.now() };
    } catch (caught) {
      return { kind: "error", message: caught instanceof ApiError ? caught.message : FALLBACK_ERROR };
    }
  }, []);

  // The courses, for their lecture materials. Not needed for the assignments, so a failure only hides the card.
  const [courses, setCourses] = useState<StudentCourseOut[]>([]);
  const loadCourses = useCallback(() => studentMaterialsClient.courses().catch(() => []), []);

  useEffect(() => {
    let cancelled = false;
    load().then((next) => {
      if (!cancelled) setState(next);
    });
    loadCourses().then((next) => {
      if (!cancelled) setCourses(next);
    });
    return () => {
      cancelled = true;
    };
  }, [load, loadCourses]);

  async function retry() {
    setState({ kind: "loading" });
    setState(await load());
  }

  async function join(code: string) {
    const enrollment = await joinCourse(code);
    // The new course's assignments and materials join the lists.
    const [next, nextCourses] = await Promise.all([load(), loadCourses()]);
    setState(next);
    setCourses(nextCourses);
    return enrollment;
  }

  return (
    <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_20rem] lg:items-start">
      <div className="flex min-w-0 flex-col gap-8">
        <HomeBody state={state} onRetry={retry} />
      </div>
      {/* Joining is occasional, so it sits beside the list, always in the same place (moving it
          would lose its message after a join). */}
      <aside aria-label="Courses and help" className="flex flex-col gap-4 lg:sticky lg:top-8">
        <div className="rounded-xl border border-line bg-surface p-4">
          <JoinCourseForm onJoin={join} />
        </div>
        {courses.length > 0 && <YourCourses courses={courses} />}
        <FiveSteps />
      </aside>
    </div>
  );
}

function SampleLink() {
  return (
    <Link href={studentAssignmentRoute(MOCK_ASSIGNMENT_ID)} className={LINK}>
      Try the sample assignment
    </Link>
  );
}

/** How every assignment goes, for a student who's new to it. */
function FiveSteps() {
  return (
    <section aria-labelledby="five-steps-heading" className="flex flex-col gap-3 rounded-xl border border-line bg-surface p-4">
      <h2 id="five-steps-heading" className="text-headline">
        How each assignment works
      </h2>
      <ol className="flex flex-col gap-3">
        {STEP_ORDER.map((step, index) => (
          <li key={step} className="flex items-start gap-3">
            <span
              aria-hidden="true"
              className="flex size-6 shrink-0 items-center justify-center rounded-full bg-brand text-caption font-semibold text-brand-foreground"
            >
              {index + 1}
            </span>
            <span className="flex flex-col">
              <span className="text-callout font-medium">{STEP_LABELS[step]}</span>
              <span className="text-footnote text-muted">{STEP_HINTS[step]}</span>
            </span>
          </li>
        ))}
      </ol>
      <p className="text-footnote text-muted">
        New to it? <SampleLink />.
      </p>
    </section>
  );
}

function HomeBody({ state, onRetry }: { state: LoadState; onRetry: () => void }) {
  switch (state.kind) {
    case "loading":
      return (
        <div className="flex flex-col gap-4">
          <p role="status" className="sr-only">
            Loading your assignments…
          </p>
          <div className="h-20 rounded-xl bg-line motion-safe:animate-pulse" />
          <div className="h-40 rounded-xl bg-line motion-safe:animate-pulse" />
          <div className="h-56 rounded-xl bg-line motion-safe:animate-pulse" />
        </div>
      );
    case "error":
      return (
        <div role="alert" className="flex flex-col items-start gap-3 rounded-xl border border-line bg-surface p-4">
          <p className="text-body">{state.message}</p>
          <Button variant="tinted" onClick={onRetry}>
            Try again
          </Button>
        </div>
      );
    case "ready":
      return state.assignments.length === 0 ? (
        <div className="flex flex-col gap-2 rounded-xl border border-line bg-surface p-6">
          <p className="text-headline">No assignments yet</p>
          <p className="text-callout text-muted">
            Join a course with the code from your professor. Its assignments show up here once they&apos;re published.
            Meanwhile, <SampleLink /> to see how the five steps work.
          </p>
        </div>
      ) : (
        <AssignmentGroups assignments={state.assignments} now={state.now} />
      );
  }
}

function AssignmentGroups({ assignments, now }: { assignments: readonly StudentAssignmentOut[]; now: number }) {
  const { toDo, submitted } = splitByProgress(assignments);
  const [upNext, ...rest] = toDo;

  return (
    <>
      <StatusSummary assignments={assignments} />
      {upNext ? (
        <UpNextCard assignment={upNext} />
      ) : (
        <p className="rounded-xl border border-line bg-surface p-6 text-callout text-muted">
          All caught up. New assignments show up here when your professor publishes them.
        </p>
      )}
      {rest.length > 0 && (
        <section aria-labelledby="student-to-do" className="flex flex-col gap-3">
          <h2 id="student-to-do" className="text-headline">
            Also to do
          </h2>
          <StudentAssignmentList label="Also to do" assignments={rest} now={now} />
        </section>
      )}
      {submitted.length > 0 && (
        <section aria-labelledby="student-submitted" className="flex flex-col gap-3">
          <h2 id="student-submitted" className="text-headline">
            Submitted
          </h2>
          <StudentAssignmentList label="Submitted" assignments={submitted} now={now} />
        </section>
      )}
    </>
  );
}

/** Three counts at a glance: started, not started and handed in. */
function StatusSummary({ assignments }: { assignments: readonly StudentAssignmentOut[] }) {
  const count = (status: StudentAssignmentOut["status"]) =>
    assignments.filter((assignment) => assignment.status === status).length;
  const tiles = [
    { label: "In progress", value: count(SubmissionStatus.IN_PROGRESS) },
    { label: "Not started", value: count(null) },
    { label: "Submitted", value: count(SubmissionStatus.SUBMITTED) },
  ];

  return (
    <dl className="grid grid-cols-3 gap-3">
      {tiles.map((tile) => (
        <div key={tile.label} className="flex flex-col gap-1 rounded-xl border border-line bg-surface px-4 py-3">
          <dt className="text-footnote text-muted">{tile.label}</dt>
          <dd className="font-serif text-large-title tabular-nums">{tile.value}</dd>
        </div>
      ))}
    </dl>
  );
}
