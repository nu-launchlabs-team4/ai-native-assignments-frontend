interface SubmissionProgressProps {
  submitted: number;
  inProgress: number;
  /** Students in the course. */
  studentCount: number;
}

/** "8 of 30 submitted · 4 working", as words with a thin bar. Counts only, never scores. */
export function SubmissionProgress({ submitted, inProgress, studentCount }: SubmissionProgressProps) {
  if (studentCount === 0) return <span className="text-footnote text-muted">No students yet</span>;
  const words = [`${submitted} of ${studentCount} submitted`, inProgress > 0 && `${inProgress} working`]
    .filter(Boolean)
    .join(" · ");

  return (
    <span className="flex flex-col gap-1">
      <span className="text-footnote tabular-nums text-muted">{words}</span>
      {/* A native bar: its length comes from value and max, with no inline style. */}
      <progress
        aria-hidden="true"
        value={submitted}
        max={studentCount}
        className="h-1.5 w-full min-w-24 appearance-none overflow-hidden rounded-full bg-fill [&::-moz-progress-bar]:rounded-full [&::-moz-progress-bar]:bg-foreground/80 [&::-webkit-progress-bar]:bg-fill [&::-webkit-progress-value]:rounded-full [&::-webkit-progress-value]:bg-foreground/80"
      />
    </span>
  );
}
