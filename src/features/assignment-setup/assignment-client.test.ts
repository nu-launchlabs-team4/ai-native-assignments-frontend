import { beforeEach, describe, expect, it, vi } from "vitest";

import { ApiError, apiFetch } from "@/lib/api";
import { AnswerType } from "@/lib/constants";

import { apiAssignmentClient, assignmentClientFor, toUpdateBody } from "./assignment-client";
import { MOCK_DRAFT } from "./mock-draft";

vi.mock("@/lib/api", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/api")>()),
  apiFetch: vi.fn(),
}));

const REAL = { ...MOCK_DRAFT, id: "a 1" };

describe("toUpdateBody", () => {
  it("sends only the editable fields, with questions in order and no ids", () => {
    const body = toUpdateBody(MOCK_DRAFT);

    expect(Object.keys(body)).toEqual([
      "title",
      "instructions",
      "ai_policy",
      "help_level",
      "final_check",
      "rubric_points_visible",
      "test_runs_enabled",
      "previous_assignment_id",
      "questions",
    ]);
    expect(body.questions[0]).toEqual({
      prompt: MOCK_DRAFT.questions[0].prompt,
      answer_type: "code",
      language: "python",
      starter_code: MOCK_DRAFT.questions[0].starter_code,
      link_labels: null,
      starter_files: null,
      rubric: null,
    });
    expect(body.questions.map((question) => question.answer_type)).toEqual(["code", "text", "math"]);
  });

  it("sends a trimmed rubric, and none for an empty one", () => {
    const graded = {
      ...MOCK_DRAFT.questions[1],
      rubric: [{ title: " Graph correct ", description: " Every conflict ", points: 4 }],
    };
    const empty = { ...MOCK_DRAFT.questions[1], rubric: [] };

    const body = toUpdateBody({ ...MOCK_DRAFT, questions: [graded, empty] });

    expect(body.questions[0].rubric).toEqual([{ title: "Graph correct", description: "Every conflict", points: 4 }]);
    expect(body.questions[1].rubric).toBeNull();
  });

  it("sends a link question's trimmed link names", () => {
    const links = { ...MOCK_DRAFT.questions[1], answer_type: AnswerType.LINK, link_labels: [" Deployed app ", "Repo"] };

    const body = toUpdateBody({ ...MOCK_DRAFT, questions: [links] });

    expect(body.questions[0]).toMatchObject({ answer_type: "link", link_labels: ["Deployed app", "Repo"] });
  });
});

describe("apiAssignmentClient", () => {
  beforeEach(() => vi.mocked(apiFetch).mockReset());

  it("saves with PATCH /assignments/{id}", async () => {
    await apiAssignmentClient.save(REAL);

    expect(apiFetch).toHaveBeenCalledWith("/assignments/a%201", { method: "PATCH", body: toUpdateBody(REAL) });
  });

  it("creates with POST /assignments, adding the course", async () => {
    await apiAssignmentClient.create(REAL);

    expect(apiFetch).toHaveBeenCalledWith("/assignments", {
      method: "POST",
      body: { course_id: REAL.course_id, ...toUpdateBody(REAL) },
    });
  });

  it("attaches the PDF as a file upload to POST /assignments/{id}/pdf", async () => {
    const file = new File(["%PDF"], "week-4.pdf", { type: "application/pdf" });
    await apiAssignmentClient.attachPdf(REAL.id, file);

    const [path, init] = vi.mocked(apiFetch).mock.calls[0];
    expect(path).toBe("/assignments/a%201/pdf");
    expect(init?.method).toBe("POST");
    expect((init?.body as FormData).get("file")).toBe(file);
  });

  it("publishes with POST /assignments/{id}/publish", async () => {
    await apiAssignmentClient.publish(REAL.id);

    expect(apiFetch).toHaveBeenCalledWith("/assignments/a%201/publish", { method: "POST" });
  });
});

describe("assignmentClientFor", () => {
  it("uses the backend for real assignments", () => {
    expect(assignmentClientFor(REAL)).toBe(apiAssignmentClient);
  });

  it("keeps the sample draft in the browser and refuses edits after publishing", async () => {
    const client = assignmentClientFor(MOCK_DRAFT);

    const published = await client.publish(MOCK_DRAFT.id);

    expect(published.published_at).not.toBeNull();
    expect(apiFetch).not.toHaveBeenCalled();
    await expect(client.save(MOCK_DRAFT)).rejects.toBeInstanceOf(ApiError);
    await expect(client.publish(MOCK_DRAFT.id)).rejects.toMatchObject({ status: 409 });
  });
});

describe("listCourseAssignments", () => {
  it("lists a course's assignments", async () => {
    vi.mocked(apiFetch).mockResolvedValueOnce([]);

    await apiAssignmentClient.listCourseAssignments("c 1");

    expect(apiFetch).toHaveBeenLastCalledWith("/assignments?course_id=c%201");
  });
});
