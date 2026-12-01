import type { StudentAssignmentOut } from "@/lib/api-types";
import { STEP_LABELS, STEP_ORDER, SubmissionStatus } from "@/lib/constants";

/**
 * What's left to do, soonest due first and undated last (started work first on a tie), then
 * what's handed in. Otherwise the order stays as given (newest first).
 */
export function splitByProgress(assignments: readonly StudentAssignmentOut[]): {
  toDo: StudentAssignmentOut[];
  submitted: StudentAssignmentOut[];
} {
  const due = (assignment: StudentAssignmentOut) =>
    assignment.due_at === null ? Number.POSITIVE_INFINITY : Date.parse(assignment.due_at);
  // On the same due date (or none), work already started comes before work not yet opened.
  const started = (assignment: StudentAssignmentOut) => (assignment.status === null ? 1 : 0);
  return {
    toDo: assignments
      .filter((assignment) => assignment.status !== SubmissionStatus.SUBMITTED)
      .sort((a, b) => due(a) - due(b) || started(a) - started(b)),
    submitted: assignments.filter((assignment) => assignment.status === SubmissionStatus.SUBMITTED),
  };
}

/** Where the student is on an assignment: "Not started", "Step 2 of 5: Feedback" or "Submitted". */
export function progressLabel(assignment: StudentAssignmentOut): string {
  if (assignment.status === null || assignment.current_step === null) return "Not started";
  if (assignment.status === SubmissionStatus.SUBMITTED) return "Submitted";
  const stepNumber = STEP_ORDER.indexOf(assignment.current_step) + 1;
  return `Step ${stepNumber} of ${STEP_ORDER.length}: ${STEP_LABELS[assignment.current_step]}`;
}
