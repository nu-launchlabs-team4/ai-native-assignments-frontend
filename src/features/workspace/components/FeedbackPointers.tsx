import { linesLabel, locationKey } from "@/features/chat/feedback-locations";
import type { FeedbackLocation } from "@/features/chat/types";

interface FeedbackPointersProps {
  locations: readonly FeedbackLocation[];
  onReveal: (location: FeedbackLocation) => void;
}

/**
 * The tutor's pointers for this question, as a list above the editor. The editor marks the
 * same lines, but its markers can't be reached by keyboard or read by screen readers.
 */
export function FeedbackPointers({ locations, onReveal }: FeedbackPointersProps) {
  return (
    <section aria-labelledby="feedback-pointers" className="flex flex-col gap-1 border-b border-line px-4 py-2 text-sm">
      <h3 id="feedback-pointers" className="text-xs font-semibold text-muted">
        The tutor pointed to
      </h3>
      <ul className="flex flex-col gap-1">
        {locations.map((location) => (
          <li key={locationKey(location)} className="flex flex-wrap items-baseline gap-x-2">
            <button
              type="button"
              onClick={() => onReveal(location)}
              className="flex items-center gap-1.5 rounded-sm font-medium text-foreground underline underline-offset-2 hover:text-brand-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus pointer-coarse:min-h-11"
            >
              <span aria-hidden="true" className="h-3 w-1 rounded-full bg-warning" />
              {linesLabel(location)}
              <span className="sr-only">, show in the editor</span>
            </button>
            <span className="text-muted">{location.note}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}
