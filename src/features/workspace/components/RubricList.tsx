import type { RubricCriterion } from "../types";

/** "What's graded" under a question: the professor's criteria, with points if they show them. */
export function RubricList({ rubric }: { rubric: readonly RubricCriterion[] }) {
  const showsPoints = rubric.some((criterion) => criterion.points !== null);
  const total = rubric.reduce((sum, criterion) => sum + (criterion.points ?? 0), 0);

  return (
    <details className="group rounded-lg border border-line bg-surface-muted px-3 py-2 text-sm">
      <summary className="cursor-pointer font-medium focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus">
        What&apos;s graded
        <span className="font-normal text-muted">
          {" "}
          ({rubric.length} {rubric.length === 1 ? "criterion" : "criteria"}
          {showsPoints ? `, ${total} points` : ""})
        </span>
      </summary>
      <ul className="mt-2 flex flex-col gap-1.5">
        {rubric.map((criterion, index) => (
          <li key={index} className="flex flex-col">
            <span className="flex justify-between gap-3">
              <span className="font-medium">{criterion.title}</span>
              {criterion.points !== null && (
                <span className="shrink-0 tabular-nums text-muted">
                  {criterion.points} {criterion.points === 1 ? "point" : "points"}
                </span>
              )}
            </span>
            {criterion.description && <span className="text-muted">{criterion.description}</span>}
          </li>
        ))}
      </ul>
    </details>
  );
}
