import { STEP_LABELS } from "@/lib/constants";

import { formatDuration, timePerStep } from "../session-time";
import type { WorkSession } from "../session-types";

const BAR =
  "h-2 w-full appearance-none overflow-hidden rounded-full bg-fill [&::-moz-progress-bar]:rounded-full [&::-moz-progress-bar]:bg-foreground/80 [&::-webkit-progress-bar]:bg-fill [&::-webkit-progress-value]:rounded-full [&::-webkit-progress-value]:bg-foreground/80";

/** Total time in each of the five steps across all sessions, with a bar to compare them at a glance. */
export function TimePerStep({ sessions }: { sessions: readonly WorkSession[] }) {
  const rows = timePerStep(sessions);
  const total = rows.reduce((sum, row) => sum + row.seconds, 0);
  const longest = Math.max(1, ...rows.map((row) => row.seconds));

  return (
    <table className="w-full text-left text-callout">
      <caption className="sr-only">Time per step</caption>
      <thead>
        <tr className="border-b border-line text-footnote text-muted">
          <th scope="col" className="w-28 py-2 font-medium">
            Step
          </th>
          {/* The bars only repeat the times beside them, so screen readers skip this column. */}
          <td aria-hidden="true" />
          <th scope="col" className="w-28 py-2 text-right font-medium">
            Time
          </th>
        </tr>
      </thead>
      <tbody>
        {rows.map(({ step, seconds }) => (
          <tr key={step} className="border-b border-line">
            <th scope="row" className="py-2 font-normal">
              {STEP_LABELS[step]}
            </th>
            <td aria-hidden="true" className="px-3 py-2">
              {/* A native bar: its length comes from value and max, with no inline style. */}
              <progress value={seconds} max={longest} className={BAR} />
            </td>
            <td className="py-2 text-right tabular-nums">
              {seconds > 0 ? formatDuration(seconds) : <span className="text-muted">Not reached</span>}
            </td>
          </tr>
        ))}
      </tbody>
      <tfoot>
        <tr>
          <th scope="row" className="py-2 font-semibold">
            Total
          </th>
          <td aria-hidden="true" />
          <td className="py-2 text-right font-semibold tabular-nums">{formatDuration(total)}</td>
        </tr>
      </tfoot>
    </table>
  );
}
