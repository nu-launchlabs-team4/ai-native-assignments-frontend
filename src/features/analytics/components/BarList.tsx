import type { ReactNode } from "react";

export interface Bar {
  key: string;
  label: ReactNode;
  value: number;
  /** The full length, such as the number of enrolled students. */
  max: number;
  /** The value as words, such as "18 of 24". It's what screen readers read; the bar is decoration. */
  valueText: string;
}

/**
 * A single-series bar chart as a list: each row names its value in text, so nothing depends
 * on color or on seeing the bar. One neutral ink on a light track, thin, rounded at the end.
 */
export function BarList({ label, bars }: { label: string; bars: readonly Bar[] }) {
  return (
    <ul aria-label={label} className="flex flex-col gap-2">
      {bars.map((bar) => (
        <li key={bar.key} className="grid grid-cols-[9.5rem_minmax(0,1fr)_4.5rem] items-center gap-3 text-callout">
          <span>{bar.label}</span>
          {/* A native bar: its length comes from value and max, with no inline style. */}
          <progress
            aria-hidden="true"
            value={bar.value}
            max={Math.max(bar.max, 1)}
            className="h-2 w-full appearance-none overflow-hidden rounded-full bg-fill [&::-moz-progress-bar]:rounded-full [&::-moz-progress-bar]:bg-foreground/80 [&::-webkit-progress-bar]:bg-fill [&::-webkit-progress-value]:rounded-full [&::-webkit-progress-value]:bg-foreground/80"
          />
          <span className="text-right tabular-nums text-muted">{bar.valueText}</span>
        </li>
      ))}
    </ul>
  );
}
