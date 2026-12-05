import { apiFetch } from "@/lib/api";
import type { AssignmentSubmissionsOut } from "@/lib/api-types";
import { API_PATHS } from "@/lib/constants";

import { MOCK_DRAFT } from "./mock-draft";
import { createMockAssignmentClient } from "./mock-assignment-client";
import type { SetupAssignment } from "./types";

/** The calls the setup page makes. Each returns the assignment as the backend now has it. */
export interface AssignmentClient {
  /** Save the professor's edits. The questions replace the old list, in this order. */
  save(assignment: SetupAssignment): Promise<SetupAssignment>;
  /** Publish the draft so students can see it. */
  publish(assignmentId: string): Promise<SetupAssignment>;
  /** The course's assignments, for choosing one this assignment builds on. */
  listCourseAssignments(courseId: string): Promise<SetupAssignment[]>;
  /** How many students have started it: their work is deleted with it. */
  countStudentsWithWork(assignmentId: string): Promise<number>;
  /** Delete the assignment with every student's work on it. Can't be undone. */
  remove(assignmentId: string): Promise<void>;
}

/** The editable fields, as PATCH /assignments/{id} takes them (POST /assignments adds course_id). */
export function toUpdateBody(assignment: SetupAssignment) {
  return {
    title: assignment.title,
    instructions: assignment.instructions,
    ai_policy: assignment.ai_policy,
    help_level: assignment.help_level,
    final_check: assignment.final_check,
    rubric_points_visible: assignment.rubric_points_visible,
    due_at: assignment.due_at,
    points: assignment.points,
    test_runs_enabled: assignment.test_runs_enabled,
    question_help: assignment.question_help,
    evaluate_step: assignment.evaluate_step,
    previous_assignment_id: assignment.previous_assignment_id,
    questions: assignment.questions.map(({ prompt, answer_type, language, starter_code, link_labels, starter_files, rubric }) => ({
      prompt,
      answer_type,
      language,
      starter_code,
      link_labels: link_labels?.map((label) => label.trim()) ?? null,
      starter_files:
        starter_files?.map((file) => ({ path: file.path.trim(), content: file.content ?? "", read_only: file.read_only ?? false })) ??
        null,
      // An empty rubric is no rubric.
      rubric:
        rubric && rubric.length > 0
          ? rubric.map(({ title, description, points }) => ({ title: title.trim(), description: description.trim(), points: points ?? 0 }))
          : null,
    })),
  };
}

function assignmentPath(assignmentId: string, ...rest: string[]): string {
  return [API_PATHS.ASSIGNMENTS, encodeURIComponent(assignmentId), ...rest].join("/");
}

/** Talks to the backend's /assignments endpoints. */
export const apiAssignmentClient: AssignmentClient = {
  save: (assignment) =>
    apiFetch<SetupAssignment>(assignmentPath(assignment.id), {
      method: "PATCH",
      body: toUpdateBody(assignment),
    }),
  publish: (assignmentId) =>
    apiFetch<SetupAssignment>(assignmentPath(assignmentId, "publish"), { method: "POST" }),
  listCourseAssignments: (courseId) =>
    apiFetch<SetupAssignment[]>(`${API_PATHS.ASSIGNMENTS}?course_id=${encodeURIComponent(courseId)}`),
  countStudentsWithWork: async (assignmentId) =>
    (await apiFetch<AssignmentSubmissionsOut>(assignmentPath(assignmentId, "submissions"))).submissions.length,
  remove: (assignmentId) => apiFetch<void>(assignmentPath(assignmentId), { method: "DELETE" }),
};

/** The sample draft stays in the browser. Every real assignment uses the backend. */
export function assignmentClientFor(assignment: SetupAssignment): AssignmentClient {
  return assignment.id === MOCK_DRAFT.id ? createMockAssignmentClient(assignment) : apiAssignmentClient;
}
