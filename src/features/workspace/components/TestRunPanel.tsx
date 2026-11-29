"use client";

import { useEffect, useState } from "react";

import { Button } from "@/components/ui/Button";
import { ErrorMessage } from "@/components/ui/ErrorMessage";
import type { CaseResultOut, TestRunOut } from "@/lib/api-types";
import { CaseOutcome, RunStatus } from "@/lib/constants";

import type { AnswerTestActions } from "../types";

interface TestRunPanelProps {
  questionId: string;
  actions: AnswerTestActions;
}

const OUTCOME_LABELS: Record<CaseOutcome, string> = {
  [CaseOutcome.PASSED]: "Passed",
  [CaseOutcome.FAILED]: "Failed",
  [CaseOutcome.SKIPPED]: "Skipped",
};

/**
 * Run tests for a code project: the project's own tests and the course's, in a sandbox. Shows
 * the latest run: each test passing or failing, and what the compiler and tests printed.
 */
export function TestRunPanel({ questionId, actions }: TestRunPanelProps) {
  const [run, setRun] = useState<TestRunOut | null>(null);
  const [running, setRunning] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let current = true;
    actions
      .latest(questionId)
      .then((latest) => {
        if (current && latest) setRun(latest);
      })
      // The last run is a convenience: without it the panel still runs tests.
      .catch(() => undefined);
    return () => {
      current = false;
    };
  }, [actions, questionId]);

  async function runTests() {
    setRunning(true);
    setError(null);
    try {
      setRun(await actions.run(questionId));
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "The tests couldn't run. Try again.");
    } finally {
      setRunning(false);
    }
  }

  return (
    <section aria-label="Tests" className="flex max-h-64 shrink-0 flex-col gap-2 overflow-y-auto border-t border-line p-3">
      <div className="flex items-center gap-3">
        <h3 className="text-footnote font-semibold">Tests</h3>
        <p role="status" className="min-w-0 flex-1 truncate text-footnote text-muted">
          {running ? "Running your tests. This can take up to a minute." : run ? summary(run) : null}
        </p>
        <Button variant="tinted" size="small" onClick={runTests} disabled={running}>
          {running ? "Running…" : "Run tests"}
        </Button>
      </div>
      {error && (
        <ErrorMessage role="alert" className="text-footnote">
          {error}
        </ErrorMessage>
      )}
      {!run && !running && !error && (
        <p className="text-footnote text-muted">
          Run your tests and the course&apos;s in a sandbox, to check your work the way it&apos;s graded. Your
          professor sees each run as context, never as a score.
        </p>
      )}
      {run && run.tests.length > 0 && (
        <ul className="flex flex-col gap-1">
          {run.tests.map((test, index) => (
            <TestRow key={`${index}-${test.name}`} test={test} />
          ))}
        </ul>
      )}
      {run && run.output && (
        // Open when there are no per-test results to read, such as a compile error.
        <details open={run.status === RunStatus.ERROR} className="text-footnote">
          <summary className="cursor-pointer text-muted">Output</summary>
          <pre className="mt-1 max-h-48 overflow-auto rounded-md bg-surface-muted p-2 font-mono text-xs whitespace-pre-wrap">
            {run.output}
          </pre>
        </details>
      )}
    </section>
  );
}

function TestRow({ test }: { test: CaseResultOut }) {
  return (
    <li className="flex items-start gap-2 font-mono text-xs">
      <OutcomeIcon outcome={test.outcome} />
      <span className="sr-only">{OUTCOME_LABELS[test.outcome]}: </span>
      <span className="min-w-0 flex-1">
        <span className="break-all">{test.name}</span>
        {test.message && <span className="block font-sans break-words text-muted">{test.message}</span>}
      </span>
    </li>
  );
}

/** A check, a cross or a dash: different shapes, so the outcome never rests on color alone. */
function OutcomeIcon({ outcome }: { outcome: CaseOutcome }) {
  const common = { "aria-hidden": true, viewBox: "0 0 16 16", className: "mt-px size-3.5 shrink-0" } as const;
  if (outcome === CaseOutcome.PASSED) {
    return (
      <svg {...common} className={`${common.className} text-success`} fill="none" stroke="currentColor" strokeWidth="2">
        <path d="m3 8.5 3.2 3L13 4.5" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    );
  }
  if (outcome === CaseOutcome.FAILED) {
    return (
      <svg {...common} className={`${common.className} text-danger`} fill="none" stroke="currentColor" strokeWidth="2">
        <path d="m4 4 8 8M12 4l-8 8" strokeLinecap="round" />
      </svg>
    );
  }
  return (
    <svg {...common} className={`${common.className} text-muted`} fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M4 8h8" strokeLinecap="round" />
    </svg>
  );
}

/** The run in one line: what happened, and how long it took. */
export function summary(run: TestRunOut): string {
  const seconds = `${(run.duration_ms / 1000).toFixed(1)} s`;
  const skipped = run.skipped > 0 ? `, ${run.skipped} skipped` : "";
  switch (run.status) {
    case RunStatus.PASSED:
      return `All ${run.passed} ${run.passed === 1 ? "test" : "tests"} passed${skipped} in ${seconds}`;
    case RunStatus.FAILED:
      return `${run.passed} passed, ${run.failed} failed${skipped} in ${seconds}`;
    case RunStatus.NO_TESTS:
      return "No tests found. Add a test file, such as test/JsonNodeTest.java";
    case RunStatus.ERROR:
      return "The code didn't compile, or the tests crashed. See the output";
    case RunStatus.TIMED_OUT:
      return "The tests ran out of time after a minute. Check for an endless loop";
  }
}
