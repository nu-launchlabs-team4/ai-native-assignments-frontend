import Link from "next/link";

import { DueDate } from "@/components/DueDate";
import { buttonClassName } from "@/components/ui/Button";
import type { StudentAssignmentOut } from "@/lib/api-types";
import { studentAssignmentRoute } from "@/lib/constants";

import { progressLabel } from "../progress";
import { StepProgress } from "./StepProgress";

/** The one assignment to work on next, the soonest due, with a button straight back into it. */
export function UpNextCard({ assignment }: { assignment: StudentAssignmentOut }) {
  const started = assignment.status !== null;

  return (
    <section
      aria-labelledby="up-next-heading"
      className="flex flex-col gap-5 rounded-xl border border-line border-l-4 border-l-brand bg-surface p-5 sm:p-6"
    >
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex min-w-0 flex-col gap-1">
          <h2 id="up-next-heading" className="text-caption font-semibold uppercase tracking-wide text-brand-text">
            Up next
          </h2>
          <p className="font-serif text-title">{assignment.title}</p>
          <p className="text-callout text-muted">
            {assignment.course_title}
            {assignment.due_at && (
              <>
                {" · Due "}
                <DueDate iso={assignment.due_at} />
              </>
            )}
          </p>
        </div>
        <Link href={studentAssignmentRoute(assignment.id)} className={buttonClassName({ variant: "filled" })}>
          {started ? "Continue" : "Start"}
          <span className="sr-only">: {assignment.title}</span>
        </Link>
      </div>
      <div className="flex flex-col gap-2">
        <p className="text-footnote font-medium">{progressLabel(assignment)}</p>
        <StepProgress assignment={assignment} showLabels />
      </div>
    </section>
  );
}
