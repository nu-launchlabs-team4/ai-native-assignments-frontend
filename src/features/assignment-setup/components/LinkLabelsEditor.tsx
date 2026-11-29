import { Button } from "@/components/ui/Button";
import { ErrorMessage } from "@/components/ui/ErrorMessage";
import { MAX_LINK_LABEL_CHARS, MAX_LINKS_PER_QUESTION } from "@/lib/constants";

interface LinkLabelsEditorProps {
  idPrefix: string;
  labels: readonly string[];
  /** Why the labels can't be saved yet, or null. */
  problem: string | null;
  onChange: (labels: string[]) => void;
}

/** The links a link question asks students for, such as "Deployed app" and "Source repository". */
export function LinkLabelsEditor({ idPrefix, labels, problem, onChange }: LinkLabelsEditorProps) {
  const errorId = `${idPrefix}-links-error`;

  function rename(index: number, label: string) {
    onChange(labels.map((current, at) => (at === index ? label : current)));
  }

  return (
    <fieldset className="flex w-full flex-col gap-2" aria-describedby={problem ? errorId : undefined}>
      <legend className="mb-2 text-footnote font-semibold">Links students give</legend>
      {labels.map((label, index) => (
        <div key={index} className="flex items-center gap-2">
          <label htmlFor={`${idPrefix}-link-${index}`} className="sr-only">
            Link {index + 1} name
          </label>
          <input
            id={`${idPrefix}-link-${index}`}
            value={label}
            maxLength={MAX_LINK_LABEL_CHARS}
            placeholder="Deployed app"
            onChange={(event) => rename(index, event.target.value)}
            className="min-w-0 flex-1 rounded-lg border border-field bg-surface px-3 py-1.5 text-callout text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus pointer-coarse:min-h-11"
          />
          {labels.length > 1 && (
            <Button
              variant="plain"
              size="small"
              onClick={() => onChange(labels.filter((_, at) => at !== index))}
              aria-label={`Remove link ${index + 1}${label.trim() ? `, ${label.trim()}` : ""}`}
            >
              Remove
            </Button>
          )}
        </div>
      ))}
      {labels.length < MAX_LINKS_PER_QUESTION && (
        <Button variant="plain" size="small" className="self-start" onClick={() => onChange([...labels, ""])}>
          Add a link
        </Button>
      )}
      {problem && (
        <ErrorMessage id={errorId} className="text-callout font-medium">
          {problem}
        </ErrorMessage>
      )}
    </fieldset>
  );
}
