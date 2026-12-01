import type { StudentAssignmentOut } from "@/lib/api-types";
import { STEP_LABELS, STEP_ORDER, SubmissionStatus } from "@/lib/constants";

type SegmentState = "done" | "current" | "todo";

/** Each of the five steps: done, the one the student is on, or still to come. */
export function stepStates(assignment: StudentAssignmentOut): SegmentState[] {
  if (assignment.status === SubmissionStatus.SUBMITTED) return STEP_ORDER.map(() => "done");
  const current = assignment.current_step === null ? -1 : STEP_ORDER.indexOf(assignment.current_step);
  return STEP_ORDER.map((_, index) => (index < current ? "done" : index === current ? "current" : "todo"));
}

const SEGMENT: Record<SegmentState, string> = {
  done: "bg-foreground/80",
  current: "bg-brand",
  todo: "bg-fill",
};

interface StepProgressProps {
  assignment: StudentAssignmentOut;
  /** The step names under the bar, with the current one in red. */
  showLabels?: boolean;
}

/**
 * The five steps as a segmented bar. Decoration only: the text beside it (progressLabel)
 * says the same thing for screen readers and without color.
 */
export function StepProgress({ assignment, showLabels = false }: StepProgressProps) {
  const states = stepStates(assignment);

  return (
    <div aria-hidden="true" className="flex flex-col gap-1.5">
      <div className="grid grid-cols-5 gap-1">
        {states.map((state, index) => (
          <span key={STEP_ORDER[index]} className={`h-1.5 rounded-full ${SEGMENT[state]}`} />
        ))}
      </div>
      {showLabels && (
        <div className="grid grid-cols-5 gap-1">
          {states.map((state, index) => (
            <span
              key={STEP_ORDER[index]}
              className={`truncate text-caption ${state === "current" ? "font-semibold text-brand-text" : "text-muted"}`}
            >
              {STEP_LABELS[STEP_ORDER[index]]}
            </span>
          ))}
        </div>
      )}
    </div>
  );
}
