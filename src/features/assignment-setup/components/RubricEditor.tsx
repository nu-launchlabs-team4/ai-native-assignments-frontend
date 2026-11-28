import { Button } from "@/components/ui/Button";
import { ErrorMessage } from "@/components/ui/ErrorMessage";
import type { RubricCriterionOut } from "@/lib/api-types";
import { MAX_RUBRIC_CRITERIA, MAX_RUBRIC_DESCRIPTION_CHARS, MAX_RUBRIC_POINTS, MAX_RUBRIC_TITLE_CHARS } from "@/lib/constants";

const FIELD =
  "rounded-lg border border-field bg-surface px-3 py-1.5 text-callout text-foreground placeholder:text-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus pointer-coarse:min-h-11";

interface RubricEditorProps {
  idPrefix: string;
  rubric: readonly RubricCriterionOut[];
  /** Why the rubric can't be saved yet, or null. */
  problem: string | null;
  onChange: (rubric: RubricCriterionOut[]) => void;
}

/** How the professor grades a question: criteria with points, in order. Optional. */
export function RubricEditor({ idPrefix, rubric, problem, onChange }: RubricEditorProps) {
  const total = rubric.reduce((sum, criterion) => sum + (criterion.points ?? 0), 0);

  function update(index: number, change: Partial<RubricCriterionOut>) {
    onChange(rubric.map((criterion, at) => (at === index ? { ...criterion, ...change } : criterion)));
  }

  function move(index: number, by: -1 | 1) {
    const next = [...rubric];
    [next[index], next[index + by]] = [next[index + by], next[index]];
    onChange(next);
  }

  return (
    <fieldset className="flex w-full flex-col gap-3" aria-describedby={problem ? `${idPrefix}-rubric-error` : undefined}>
      <legend className="mb-1 flex w-full items-baseline justify-between text-footnote font-semibold">
        <span>Rubric (optional)</span>
        {rubric.length > 0 && <span className="font-normal text-muted">{total} points</span>}
      </legend>
      {rubric.length === 0 && (
        <p className="text-callout text-muted">Add what you grade, and the AI tutor will point its feedback at it.</p>
      )}
      {rubric.map((criterion, index) => {
        const id = `${idPrefix}-criterion-${index}`;
        const name = criterion.title.trim() || `criterion ${index + 1}`;
        return (
          <div key={index} className="flex flex-col gap-2 rounded-lg border border-line p-3">
            <div className="flex flex-wrap items-end gap-2">
              <div className="flex min-w-40 flex-1 flex-col gap-1">
                <label htmlFor={`${id}-title`} className="text-footnote text-muted">
                  Criterion {index + 1}
                </label>
                <input
                  id={`${id}-title`}
                  value={criterion.title}
                  maxLength={MAX_RUBRIC_TITLE_CHARS}
                  placeholder="Precedence graph correct"
                  onChange={(event) => update(index, { title: event.target.value })}
                  className={FIELD}
                />
              </div>
              <div className="flex w-24 flex-col gap-1">
                <label htmlFor={`${id}-points`} className="text-footnote text-muted">
                  Points
                </label>
                <input
                  id={`${id}-points`}
                  type="number"
                  inputMode="numeric"
                  min={0}
                  max={MAX_RUBRIC_POINTS}
                  step={1}
                  value={criterion.points ?? ""}
                  onChange={(event) => update(index, { points: event.target.value === "" ? null : Number(event.target.value) })}
                  className={FIELD}
                />
              </div>
            </div>
            <label htmlFor={`${id}-description`} className="sr-only">
              Criterion {index + 1} description
            </label>
            <input
              id={`${id}-description`}
              value={criterion.description}
              maxLength={MAX_RUBRIC_DESCRIPTION_CHARS}
              placeholder="What full marks look like (optional)"
              onChange={(event) => update(index, { description: event.target.value })}
              className={FIELD}
            />
            <div className="flex gap-1">
              <Button variant="plain" size="small" disabled={index === 0} onClick={() => move(index, -1)} aria-label={`Move ${name} up`}>
                Move up
              </Button>
              <Button
                variant="plain"
                size="small"
                disabled={index === rubric.length - 1}
                onClick={() => move(index, 1)}
                aria-label={`Move ${name} down`}
              >
                Move down
              </Button>
              <Button
                variant="plain"
                size="small"
                onClick={() => onChange(rubric.filter((_, at) => at !== index))}
                aria-label={`Remove ${name}`}
              >
                Remove
              </Button>
            </div>
          </div>
        );
      })}
      {rubric.length < MAX_RUBRIC_CRITERIA && (
        <Button
          variant="plain"
          size="small"
          className="self-start"
          onClick={() => onChange([...rubric, { title: "", description: "", points: 1 }])}
        >
          Add a criterion
        </Button>
      )}
      {problem && (
        <ErrorMessage id={`${idPrefix}-rubric-error`} className="text-callout font-medium">
          {problem}
        </ErrorMessage>
      )}
    </fieldset>
  );
}
