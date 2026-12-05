import { Button } from "@/components/ui/Button";

import type { Passage } from "../selection";

interface QuoteChipProps {
  passage: Passage;
  /** Where the passage is from, such as "Topic 2: The median". Null when it spans topics. */
  source: string | null;
  onRemove: () => void;
}

/** The passage the next question is about, above the message box, with a way to drop it. */
export function QuoteChip({ passage, source, onRemove }: QuoteChipProps) {
  return (
    <figure className="flex flex-col gap-1 rounded-lg border border-line bg-surface-muted p-2.5">
      <figcaption className="flex items-center justify-between gap-2 text-caption text-muted">
        <span className="truncate">
          Asking about{source ? ` ${source}` : " this passage"}
          {passage.clipped && " (the start of it)"}
        </span>
        <Button variant="plain" size="small" onClick={onRemove} aria-label="Remove the passage">
          Remove
        </Button>
      </figcaption>
      <blockquote className="line-clamp-3 border-l-2 border-brand-text pl-2 text-footnote whitespace-pre-wrap break-words text-foreground">
        {passage.text}
      </blockquote>
    </figure>
  );
}
