import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import type { TestRunOut } from "@/lib/api-types";
import { CaseOutcome, RunStatus, Step } from "@/lib/constants";

import type { AnswerTestActions } from "../types";
import { summary, TestRunPanel } from "./TestRunPanel";

function testRun(overrides: Partial<TestRunOut> = {}): TestRunOut {
  return {
    id: "run-1",
    submission_id: "s-1",
    question_id: "q1",
    step: Step.ATTEMPT,
    status: RunStatus.FAILED,
    passed: 1,
    failed: 1,
    skipped: 0,
    tests: [
      { name: "JsonStringTest.prettyPrint()", outcome: CaseOutcome.PASSED, message: null },
      { name: "JsonStringTest.equals()", outcome: CaseOutcome.FAILED, message: "expected: <a> but was: <b>" },
    ],
    output: "1 test failed",
    duration_ms: 4200,
    created_at: "2026-11-28T10:00:00Z",
    ...overrides,
  };
}

function actions(overrides: Partial<AnswerTestActions> = {}): AnswerTestActions {
  return {
    run: vi.fn().mockResolvedValue(testRun()),
    latest: vi.fn().mockResolvedValue(null),
    ...overrides,
  };
}

describe("TestRunPanel", () => {
  it("explains running tests before the first run", async () => {
    const latest = vi.fn().mockResolvedValue(null);
    render(<TestRunPanel questionId="q1" actions={actions({ latest })} />);

    await waitFor(() => expect(latest).toHaveBeenCalledWith("q1"));
    expect(screen.getByText(/never as a score/)).toBeDefined();
  });

  it("shows the last run when it opens", async () => {
    render(<TestRunPanel questionId="q1" actions={actions({ latest: vi.fn().mockResolvedValue(testRun()) })} />);

    expect(await screen.findByText("1 passed, 1 failed in 4.2 s")).toBeDefined();
  });

  it("runs the tests and lists each one with its outcome in words", async () => {
    const run = vi.fn().mockResolvedValue(testRun());
    render(<TestRunPanel questionId="q1" actions={actions({ run })} />);

    fireEvent.click(screen.getByRole("button", { name: "Run tests" }));

    expect(screen.getByRole("status").textContent).toContain("Running your tests");
    expect(screen.getByRole<HTMLButtonElement>("button", { name: "Running…" }).disabled).toBe(true);
    expect(await screen.findByText("1 passed, 1 failed in 4.2 s")).toBeDefined();
    expect(run).toHaveBeenCalledWith("q1");
    const rows = within(screen.getByRole("list")).getAllByRole("listitem");
    expect(rows[0].textContent).toBe("Passed: JsonStringTest.prettyPrint()");
    expect(rows[1].textContent).toBe("Failed: JsonStringTest.equals()expected: <a> but was: <b>");
  });

  it("opens the output when the code didn't compile", async () => {
    const compiled = testRun({ status: RunStatus.ERROR, tests: [], passed: 0, failed: 0, output: "error: ';' expected" });
    render(<TestRunPanel questionId="q1" actions={actions({ run: vi.fn().mockResolvedValue(compiled) })} />);

    fireEvent.click(screen.getByRole("button", { name: "Run tests" }));

    expect(await screen.findByText("The code didn't compile, or the tests crashed. See the output")).toBeDefined();
    expect(screen.getByText("error: ';' expected").closest("details")?.open).toBe(true);
  });

  it("keeps the output closed when there are results to read", async () => {
    render(<TestRunPanel questionId="q1" actions={actions({ latest: vi.fn().mockResolvedValue(testRun()) })} />);

    expect((await screen.findByText("1 test failed")).closest("details")?.open).toBe(false);
  });

  it("shows why the tests couldn't run", async () => {
    const run = vi.fn().mockRejectedValue(new Error("Running tests is off for this assignment"));
    render(<TestRunPanel questionId="q1" actions={actions({ run })} />);

    fireEvent.click(screen.getByRole("button", { name: "Run tests" }));

    expect((await screen.findByRole("alert")).textContent).toBe("Running tests is off for this assignment");
    expect(screen.getByRole<HTMLButtonElement>("button", { name: "Run tests" }).disabled).toBe(false);
  });

  it("still runs tests when the last run can't be loaded", async () => {
    render(<TestRunPanel questionId="q1" actions={actions({ latest: vi.fn().mockRejectedValue(new Error("offline")) })} />);

    fireEvent.click(screen.getByRole("button", { name: "Run tests" }));

    expect(await screen.findByText("1 passed, 1 failed in 4.2 s")).toBeDefined();
  });
});

describe("summary", () => {
  it.each([
    [{ status: RunStatus.PASSED, passed: 3, failed: 0 }, "All 3 tests passed in 4.2 s"],
    [{ status: RunStatus.PASSED, passed: 1, failed: 0, skipped: 1 }, "All 1 test passed, 1 skipped in 4.2 s"],
    [{ status: RunStatus.NO_TESTS }, "No tests found. Add a test file, such as test/JsonNodeTest.java"],
    [{ status: RunStatus.TIMED_OUT }, "The tests ran out of time after a minute. Check for an endless loop"],
  ] as const)("describes %o", (overrides, expected) => {
    expect(summary(testRun(overrides))).toBe(expected);
  });
});
