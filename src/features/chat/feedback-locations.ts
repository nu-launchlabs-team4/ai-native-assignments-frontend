import type { FeedbackLocation } from "./types";

/** A stable id for a location, so a highlight can be cleared on its own. */
export function locationKey(location: FeedbackLocation): string {
  return `${location.question_id}:${location.file ?? ""}:${location.start_line}-${location.end_line}`;
}

/** "line 4", "lines 4–6", or with the file in a code project, "utils.py, lines 4–6". */
export function linesLabel(location: FeedbackLocation): string {
  const lines =
    location.start_line === location.end_line
      ? `line ${location.start_line}`
      : `lines ${location.start_line}–${location.end_line}`;
  return location.file ? `${location.file}, ${lines}` : lines;
}

/** The locations in one question, and in one file when the answer is a code project. */
export function locationsIn(
  locations: readonly FeedbackLocation[],
  questionId: string,
  file?: string,
): FeedbackLocation[] {
  return locations.filter(
    (location) => location.question_id === questionId && (file === undefined || (location.file ?? null) === file),
  );
}

/** Whether an edit to lines `editStart` to `editEnd` touches a highlighted range (all 1-based, inclusive). */
export function touchesLines(editStart: number, editEnd: number, start: number, end: number): boolean {
  return editStart <= end && editEnd >= start;
}
