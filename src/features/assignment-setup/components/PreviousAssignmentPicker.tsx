"use client";

import { useEffect, useId, useState } from "react";

import type { AssignmentClient } from "../assignment-client";
import type { SetupAssignment } from "../types";

interface PreviousAssignmentPickerProps {
  client: AssignmentClient;
  courseId: string;
  /** This assignment, which can't build on itself. */
  assignmentId: string;
  value: string | null;
  onChange: (previousAssignmentId: string | null) => void;
  disabled?: boolean;
}

/** Which earlier assignment in the course this one builds on, such as A3 on A2's parser. */
export function PreviousAssignmentPicker({ client, courseId, assignmentId, value, onChange, disabled = false }: PreviousAssignmentPickerProps) {
  const selectId = useId();
  const [others, setOthers] = useState<SetupAssignment[] | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let cancelled = false;
    client
      .listCourseAssignments(courseId)
      .then((assignments) => {
        if (!cancelled) setOthers(assignments.filter((assignment) => assignment.id !== assignmentId));
      })
      .catch(() => {
        if (!cancelled) setFailed(true);
      });
    return () => {
      cancelled = true;
    };
  }, [client, courseId, assignmentId]);

  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={selectId} className="text-callout font-medium">
        Builds on
      </label>
      <select
        id={selectId}
        value={value ?? ""}
        disabled={disabled || others === null}
        onChange={(event) => onChange(event.target.value || null)}
        aria-describedby={`${selectId}-hint`}
        className="h-9 rounded-lg border border-field bg-surface px-2 text-callout text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus pointer-coarse:min-h-11"
      >
        <option value="">Nothing: a new assignment</option>
        {others?.map((assignment) => (
          <option key={assignment.id} value={assignment.id}>
            {assignment.title}
          </option>
        ))}
        {/* Keep a choice that isn't in the list (still loading, or the list failed). */}
        {value && others !== null && !others.some((assignment) => assignment.id === value) && (
          <option value={value}>The assignment chosen earlier</option>
        )}
      </select>
      <p id={`${selectId}-hint`} className="text-footnote text-muted">
        {failed
          ? "Couldn't load the course's assignments. Reload the page to choose one."
          : "Students who submitted it start from their own answers, where the questions match."}
      </p>
    </div>
  );
}
