import { MIN_STUDENTS } from "../types";

const LIST = new Intl.ListFormat("en-US", { type: "conjunction" });

/**
 * One line for the parts held back because fewer than MIN_STUDENTS students are behind them,
 * in place of an empty card per part. Nothing when every part is shown.
 */
export function HiddenNote({ parts }: { parts: readonly string[] }) {
  if (parts.length === 0) return null;
  const list = LIST.format(parts);
  return (
    <p className="rounded-lg border border-dashed border-line px-4 py-3 text-callout text-muted">
      {list.charAt(0).toUpperCase() + list.slice(1)} {parts.length === 1 ? "shows" : "show"} once {MIN_STUDENTS} or more
      students have work in, so no one student can be picked out.
    </p>
  );
}
