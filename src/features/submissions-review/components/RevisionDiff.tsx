import { DiffLineType, diffLines } from "../diff";
import type { RevisedAnswer } from "../types";

/**
 * What changed in each answer between the attempt and the revision, line by line. Long lines wrap
 * rather than run off the card. <ins> and <del> tell screen readers what changed; the +/- and the
 * styling show it on screen, so it doesn't rely on color.
 */
export function RevisionDiff({ answers }: { answers: readonly RevisedAnswer[] }) {
  return (
    <div className="flex flex-col gap-3">
      <p className="flex flex-wrap gap-x-4 gap-y-1 text-footnote text-muted">
        <span>
          <span className="font-mono text-foreground">+</span> <span className="font-semibold text-foreground">Added</span>
        </span>
        <span>
          <span className="font-mono">−</span> <span className="line-through">Removed</span>
        </span>
        <span>Unchanged lines are plain.</span>
      </p>
      {answers.map((answer) => (
        <figure key={answer.question_number} className="flex flex-col gap-1">
          <figcaption className="text-footnote font-medium text-muted">Question {answer.question_number}</figcaption>
          {answer.reason && (
            <p className="max-w-prose rounded-lg bg-surface-muted px-3 py-2 text-callout">
              <span className="font-semibold">Why they changed it:</span> {answer.reason}
            </p>
          )}
          {answer.before === answer.after ? (
            <p className="text-callout text-muted">No change.</p>
          ) : (
            <div className="flex flex-col overflow-hidden rounded-lg border border-line bg-surface-muted py-2 font-mono text-footnote">
              {diffLines(answer.before, answer.after).map((line, index) => {
                const text = line.text || " ";
                if (line.type === DiffLineType.ADDED) {
                  return (
                    <ins
                      key={index}
                      className="flex gap-2 border-l-4 border-success bg-surface px-3 py-0.5 font-semibold text-foreground no-underline"
                    >
                      <span aria-hidden="true">+</span>
                      <span className="min-w-0 whitespace-pre-wrap break-words">{text}</span>
                    </ins>
                  );
                }
                if (line.type === DiffLineType.REMOVED) {
                  return (
                    <del key={index} className="flex gap-2 border-l-4 border-line px-3 py-0.5 text-muted">
                      <span aria-hidden="true">−</span>
                      <span className="min-w-0 whitespace-pre-wrap break-words">{text}</span>
                    </del>
                  );
                }
                return (
                  <span key={index} className="flex gap-2 border-l-4 border-transparent px-3 py-0.5">
                    <span aria-hidden="true"> </span>
                    <span className="min-w-0 whitespace-pre-wrap break-words">{text}</span>
                  </span>
                );
              })}
            </div>
          )}
        </figure>
      ))}
    </div>
  );
}
