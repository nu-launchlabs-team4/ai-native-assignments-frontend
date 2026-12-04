import Link from "next/link";

import { DateTile } from "@/components/DateTile";
import { DueDate } from "@/components/DueDate";
import type { StudentAssignmentOut } from "@/lib/api-types";
import { studentAssignmentRoute, SubmissionStatus } from "@/lib/constants";

import { progressLabel } from "../progress";
import { StepProgress } from "./StepProgress";

const SOON_MS = 7 * 24 * 60 * 60 * 1000;

interface StudentAssignmentListProps {
  /** The list's accessible name, such as its section heading. */
  label: string;
  assignments: readonly StudentAssignmentOut[];
  /** When the list loaded, to mark what's due within a week. */
  now: number;
}

/** Some of the student's assignments. Each opens the workspace, where the work resumes. */
export function StudentAssignmentList({ label, assignments, now }: StudentAssignmentListProps) {
  return (
    <ul aria-label={label} className="divide-y divide-line rounded-xl border border-line bg-surface">
      {assignments.map((assignment) => {
        const submitted = assignment.status === SubmissionStatus.SUBMITTED;
        const msLeft = assignment.due_at === null ? null : Date.parse(assignment.due_at) - now;
        const soon = !submitted && msLeft !== null && msLeft >= 0 && msLeft < SOON_MS;
        return (
          <li key={assignment.id} className="flex items-start gap-4 px-4 py-4">
            {assignment.due_at ? (
              <DateTile iso={assignment.due_at} highlight={soon} />
            ) : (
              // Same width as a date tile, so the titles line up.
              <span aria-hidden="true" className="flex h-14 w-14 shrink-0 items-center justify-center rounded-md border border-dashed border-line text-caption text-muted">
                No date
              </span>
            )}
            <div className="flex min-w-0 flex-1 flex-col gap-2 sm:flex-row sm:items-center sm:gap-6">
              <div className="flex min-w-0 flex-1 flex-col">
                <Link
                  href={studentAssignmentRoute(assignment.id)}
                  className="font-medium text-foreground underline underline-offset-4 hover:text-brand-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
                >
                  {assignment.title}
                </Link>
                <span className="text-footnote text-muted">
                  {assignment.course_title}
                  {assignment.due_at && (
                    <>
                      {" · Due "}
                      <DueDate iso={assignment.due_at} hideRelative={submitted} />
                    </>
                  )}
                </span>
              </div>
              {/* A fixed width, so the bars line up from row to row. */}
              <div className="flex flex-col gap-1.5 sm:w-48 sm:shrink-0">
                <span className={`text-footnote ${submitted ? "font-medium text-success" : "text-muted"}`}>
                  {progressLabel(assignment)}
                </span>
                <StepProgress assignment={assignment} />
              </div>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
