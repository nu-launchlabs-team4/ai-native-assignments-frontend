import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import * as api from "@/lib/api";
import { ReviewPriority, SubmissionStatus } from "@/lib/constants";

import { getMockSubmission } from "../mock-submissions";
import type { AssignmentSubmissions, SubmissionDetail, SubmissionTrail } from "../types";
import { SubmissionsLoader } from "./SubmissionsLoader";
import { SummaryLoader } from "./SummaryLoader";
import { TrailLoader } from "./TrailLoader";

// The sidebar menu button in the review layout reads the route.
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), refresh: vi.fn() }),
  usePathname: () => "/professor",
}));

const ASSIGNMENT_ID = "0b8f6a52-0000-4000-8000-00000000000a";
const SUBMISSION_ID = "7d3c2a1e-0000-4000-8000-000000000001";

const SUMMARY = getMockSubmission("sub-1")!.summary!;

function detail(overrides: Partial<SubmissionDetail> = {}): SubmissionDetail {
  return {
    id: SUBMISSION_ID,
    assignment_id: ASSIGNMENT_ID,
    assignment_title: "HW 10: Concurrency control",
    student_name: "ada@uni.edu",
    status: SubmissionStatus.SUBMITTED,
    submitted_at: "2026-11-28T18:30:00Z",
    summary: SUMMARY,
    ...overrides,
  };
}

afterEach(() => vi.restoreAllMocks());

// These tests are about the table, so the analytics answer 404 and stay out of the page.
function tableOnly(table: unknown) {
  return (path: string) =>
    path.endsWith("/overview") || path.endsWith("/insights")
      ? Promise.reject(new api.ApiError("Not found", 404, "not_found", null))
      : Promise.resolve(table);
}

describe("SubmissionsLoader", () => {
  it("loads a real assignment's submissions from the backend", async () => {
    const table: AssignmentSubmissions = {
      assignment_id: ASSIGNMENT_ID,
      assignment_title: "HW 10: Concurrency control",
      submissions: [
        {
          id: SUBMISSION_ID,
          student_name: "ada@uni.edu",
          status: SubmissionStatus.SUBMITTED,
          submitted_at: "2026-11-28T18:30:00Z",
          review_priority: ReviewPriority.NEEDS_CONVERSATION,
        },
      ],
    };
    const fetchSpy = vi.spyOn(api, "apiFetch").mockImplementation(tableOnly(table) as typeof api.apiFetch);
    render(<SubmissionsLoader assignmentId={ASSIGNMENT_ID} />);

    expect(await screen.findByRole("heading", { level: 1, name: "HW 10: Concurrency control" })).toBeDefined();
    expect(fetchSpy).toHaveBeenCalledWith(`/assignments/${ASSIGNMENT_ID}/submissions`);
    expect(screen.getByText("ada@uni.edu")).toBeDefined();
    expect(screen.queryByRole("heading", { name: "Overview" })).toBeNull();
    // The way to the assignment's own page, with its settings and Delete.
    expect(screen.getByRole("link", { name: "Assignment details" }).getAttribute("href")).toBe(
      `/professor/assignments/${ASSIGNMENT_ID}`,
    );
  });

  it("says when no student has started yet", async () => {
    vi.spyOn(api, "apiFetch").mockImplementation(
      tableOnly({ assignment_id: ASSIGNMENT_ID, assignment_title: "HW 10", submissions: [] }) as typeof api.apiFetch,
    );
    render(<SubmissionsLoader assignmentId={ASSIGNMENT_ID} />);

    expect(await screen.findByText("No student has started this assignment yet.")).toBeDefined();
  });

  it("says when the assignment isn't the professor's", async () => {
    vi.spyOn(api, "apiFetch").mockRejectedValue(new api.ApiError("Assignment not found", 404, "not_found", null));
    render(<SubmissionsLoader assignmentId={ASSIGNMENT_ID} />);

    expect(await screen.findByRole("heading", { level: 1, name: "Assignment not found" })).toBeDefined();
  });

  it("still shows the sample assignment without a backend", async () => {
    const fetchSpy = vi.spyOn(api, "apiFetch");
    render(<SubmissionsLoader assignmentId="sample-1" />);

    expect(await screen.findByText("Alex Rivera")).toBeDefined();
    expect(await screen.findByRole("heading", { name: "Overview" })).toBeDefined();
    expect(await screen.findByRole("heading", { name: "Class insights" })).toBeDefined();
    expect(fetchSpy).not.toHaveBeenCalled();
  });
});

describe("SummaryLoader", () => {
  it("loads the submission and its summary from the backend", async () => {
    const fetchSpy = vi.spyOn(api, "apiFetch").mockResolvedValue(detail());
    render(<SummaryLoader submissionId={SUBMISSION_ID} />);

    expect(await screen.findByRole("heading", { level: 1, name: "ada@uni.edu" })).toBeDefined();
    expect(fetchSpy).toHaveBeenCalledWith(`/submissions/${SUBMISSION_ID}/review`);
    expect(screen.getByRole("heading", { name: "Review priority" })).toBeDefined();
  });

  it("writes a missing summary for a submitted student", async () => {
    const fetchSpy = vi
      .spyOn(api, "apiFetch")
      .mockResolvedValueOnce(detail({ summary: null }))
      .mockResolvedValueOnce(detail());
    render(<SummaryLoader submissionId={SUBMISSION_ID} />);

    fireEvent.click(await screen.findByRole("button", { name: "Write the summary now" }));

    expect(await screen.findByRole("heading", { name: "Review priority" })).toBeDefined();
    expect(fetchSpy).toHaveBeenLastCalledWith(`/submissions/${SUBMISSION_ID}/summary`, { method: "POST" });
  });

  it("shows why the summary couldn't be written", async () => {
    vi.spyOn(api, "apiFetch")
      .mockResolvedValueOnce(detail({ summary: null }))
      .mockRejectedValueOnce(new api.ApiError("The AI tutor is temporarily unavailable", 503, "unavailable", null));
    render(<SummaryLoader submissionId={SUBMISSION_ID} />);

    fireEvent.click(await screen.findByRole("button", { name: "Write the summary now" }));

    expect((await screen.findByRole("alert")).textContent).toBe("The AI tutor is temporarily unavailable");
  });

  it("waits for a student still working, without offering to write it", async () => {
    vi.spyOn(api, "apiFetch").mockResolvedValue(
      detail({ summary: null, status: SubmissionStatus.IN_PROGRESS, submitted_at: null }),
    );
    render(<SummaryLoader submissionId={SUBMISSION_ID} />);

    expect(await screen.findByText("The summary appears after ada@uni.edu submits the assignment.")).toBeDefined();
    expect(screen.queryByRole("button", { name: "Write the summary now" })).toBeNull();
  });
});

describe("TrailLoader", () => {
  it("loads the trail from the backend", async () => {
    const trail: SubmissionTrail = {
      submission_id: SUBMISSION_ID,
      assignment_title: "HW 10",
      student_name: "ada@uni.edu",
      entries: [
        {
          id: "c1",
          kind: "chat",
          created_at: "2026-11-28T17:00:00Z",
          step: "feedback",
          role: "student",
          content: "Is S1 serializable?",
        },
      ],
    };
    const fetchSpy = vi.spyOn(api, "apiFetch").mockResolvedValue(trail);
    render(<TrailLoader submissionId={SUBMISSION_ID} />);

    expect(await screen.findByText("Is S1 serializable?")).toBeDefined();
    expect(fetchSpy).toHaveBeenCalledWith(`/submissions/${SUBMISSION_ID}/trail`);
    expect(screen.getByText("Full trail · HW 10")).toBeDefined();
  });

  it("shows the error and loads again on Try again", async () => {
    vi.spyOn(api, "apiFetch")
      .mockRejectedValueOnce(new api.ApiError("The server is busy.", 503, "unavailable", null))
      .mockResolvedValueOnce({ submission_id: SUBMISSION_ID, assignment_title: "HW 10", student_name: "ada@uni.edu", entries: [] });
    render(<TrailLoader submissionId={SUBMISSION_ID} />);

    expect((await screen.findByRole("alert")).textContent).toContain("The server is busy.");
    fireEvent.click(screen.getByRole("button", { name: "Try again" }));

    expect(await screen.findByText("Full trail · HW 10")).toBeDefined();
  });
});
