import type { ReactNode } from "react";

import { GraphDrawing } from "@/features/workspace/components/GraphDrawing";
import { parseFiles } from "@/features/workspace/files";
import { parseGraph } from "@/features/workspace/graph";
import { parseProject } from "@/features/workspace/project";
import { parseLinks } from "@/features/workspace/links";
import { AnswerType, CONFIDENCE_MAX, EvaluationVerdict } from "@/lib/constants";

import type { InterviewTrailEntry, WorkTrailEntry } from "../trail";
import { type TrailAnswer, TrailEntryKind } from "../types";
import { LocalTime } from "./LocalTime";
import { RevisionDiff } from "./RevisionDiff";

// Each verdict in words and color; the words carry the meaning, so color is only a second cue.
// Whether the student agreed with the tutor, in the words the student was asked.
export const AGREED: Record<EvaluationVerdict, string> = {
  [EvaluationVerdict.CORRECT]: "Yes",
  [EvaluationVerdict.PARTLY_CORRECT]: "Partly",
  [EvaluationVerdict.INCORRECT]: "No",
};

const VERDICT_STYLE: Record<EvaluationVerdict, string> = {
  [EvaluationVerdict.CORRECT]: "border-success text-success",
  [EvaluationVerdict.PARTLY_CORRECT]: "border-warning text-warning",
  [EvaluationVerdict.INCORRECT]: "border-danger text-danger",
};

/** A card in the trail: a plain-language heading, the time, and what the student did. */
function Card({ id, title, iso, children }: { id: string; title: string; iso: string; children: ReactNode }) {
  const headingId = `trail-${id}`;
  return (
    <article aria-labelledby={headingId} className="flex flex-col gap-3 rounded-xl border border-line bg-surface p-4 sm:p-5">
      <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
        <h3 id={headingId} className="text-headline">
          {title}
        </h3>
        <LocalTime iso={iso} show="time" className="text-footnote text-muted" />
      </div>
      <div className="flex flex-col gap-3 text-body">{children}</div>
    </article>
  );
}

/** One piece of the student's own work in the trail: the attempt, a verdict, a revision or a declaration. */
export function TrailEntryView({ entry }: { entry: WorkTrailEntry }) {
  switch (entry.kind) {
    case TrailEntryKind.ATTEMPT:
      return (
        <Card id={entry.id} title="Answered on their own" iso={entry.created_at}>
          <div className="flex flex-col gap-1 rounded-lg bg-surface-muted px-4 py-3">
            <p className="text-footnote font-semibold text-muted">How they planned it</p>
            <p className="max-w-prose">{entry.approach_note}</p>
          </div>
          <Confidence value={entry.confidence} />
          {entry.answers.map((answer) => (
            <Answer key={answer.question_number} answer={answer} />
          ))}
        </Card>
      );
    case TrailEntryKind.EVALUATION:
      return (
        <Card id={entry.id} title="What they made of the feedback" iso={entry.created_at}>
          <p className="flex flex-wrap items-center gap-2">
            <span className="text-callout text-muted">Agreed with the tutor:</span>
            <span className={`rounded-full border px-2.5 py-0.5 text-callout font-semibold ${VERDICT_STYLE[entry.verdict]}`}>
              {AGREED[entry.verdict]}
            </span>
          </p>
          <p className="max-w-prose">{entry.reasoning}</p>
          <div className="flex flex-col gap-1 rounded-lg bg-surface-muted px-4 py-3">
            <p className="text-footnote font-semibold text-muted">What they&apos;ll change, or why they kept their answer</p>
            <p className="max-w-prose whitespace-pre-wrap break-words">{entry.test_case}</p>
          </div>
        </Card>
      );
    case TrailEntryKind.REVISION:
      return (
        <Card id={entry.id} title="Changed their answers" iso={entry.created_at}>
          <RevisionDiff answers={entry.answers} />
        </Card>
      );
    case TrailEntryKind.DECLARATION:
      return (
        <Card id={entry.id} title="What they say the AI contributed" iso={entry.created_at}>
          <blockquote className="max-w-prose border-l-2 border-line pl-4">{entry.text}</blockquote>
        </Card>
      );
    default: {
      // TypeScript flags this line if a new entry kind is added without a case above.
      const unhandled: never = entry;
      return unhandled;
    }
  }
}

/** The follow-up interview: each question the AI wrote from the student's work, and their answer. */
export function TrailInterview({ answers }: { answers: readonly InterviewTrailEntry[] }) {
  return (
    <section aria-label="Follow-up interview" className="flex flex-col gap-4 rounded-xl border border-line bg-surface p-4 sm:p-5">
      <p className="text-footnote text-muted">
        <span className="font-semibold text-foreground">Follow-up interview.</span> Questions the AI wrote from this
        student&apos;s own work, and their answers.
      </p>
      <ol className="flex flex-col gap-5">
        {answers.map((item, index) => (
          <li key={item.id} className="flex flex-col gap-2">
            <p className="text-caption font-semibold uppercase tracking-wide text-muted">
              Question {index + 1} of {answers.length} · <LocalTime iso={item.created_at} show="time" />
            </p>
            <p className="max-w-prose font-medium">{item.question}</p>
            <p className="max-w-prose whitespace-pre-wrap border-l-2 border-brand-text pl-4">{item.answer}</p>
          </li>
        ))}
      </ol>
    </section>
  );
}

/** How sure the student was before any feedback, as five dots and in words. */
function Confidence({ value }: { value: number }) {
  return (
    <p className="flex flex-wrap items-center gap-3 text-callout">
      <span aria-hidden="true" className="flex gap-1">
        {Array.from({ length: CONFIDENCE_MAX }, (_, index) => (
          <span key={index} className={`size-2.5 rounded-full ${index < value ? "bg-foreground" : "bg-fill"}`} />
        ))}
      </span>
      <span>
        Confidence before any feedback: <span className="font-semibold">{value} of {CONFIDENCE_MAX}</span>
      </span>
    </p>
  );
}

function Answer({ answer }: { answer: TrailAnswer }) {
  return (
    <figure className="flex flex-col gap-1">
      <figcaption className="text-footnote font-medium text-muted">Question {answer.question_number}</figcaption>
      {answer.answer_type === AnswerType.LINK ? (
        <TrailLinks content={answer.content} />
      ) : answer.answer_type === AnswerType.FILE ? (
        <TrailFiles content={answer.content} />
      ) : answer.answer_type === AnswerType.GRAPH ? (
        <GraphDrawing graph={parseGraph(answer.content)} />
      ) : answer.answer_type === AnswerType.CODE_PROJECT ? (
        <TrailProject content={answer.content} />
      ) : answer.answer_type === AnswerType.TEXT ? (
        <p className="whitespace-pre-wrap">{answer.content}</p>
      ) : (
        <pre className="whitespace-pre-wrap break-words rounded-lg border border-line bg-surface-muted p-3 font-mono text-footnote">
          {answer.content}
        </pre>
      )}
    </figure>
  );
}

/** A link answer for the professor: each label with its link, opening in a new tab. */
function TrailLinks({ content }: { content: string }) {
  const links = Object.entries(parseLinks(content));
  if (links.length === 0) return <p className="text-muted">No links given.</p>;
  return (
    <dl className="flex flex-col gap-1">
      {links.map(([label, url]) => (
        <div key={label} className="flex flex-wrap gap-x-2">
          <dt className="font-medium">{label}:</dt>
          <dd className="min-w-0 break-all">
            {url ? (
              <a
                href={url}
                target="_blank"
                rel="noopener noreferrer"
                className="text-foreground underline underline-offset-4 hover:text-brand-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
              >
                {url}{" "}
                <span className="sr-only">(opens in a new tab)</span>
              </a>
            ) : (
              <span className="text-muted">Not given</span>
            )}
          </dd>
        </div>
      ))}
    </dl>
  );
}

/** A file answer for the professor: each file's name and the student's caption. */
function TrailFiles({ content }: { content: string }) {
  const files = parseFiles(content);
  if (files.length === 0) return <p className="text-muted">No files attached.</p>;
  return (
    <ul className="flex flex-col gap-1">
      {files.map((file) => (
        <li key={file.path}>
          <span className="font-medium">{file.name}</span>
          {file.caption && <span className="text-muted">: {file.caption}</span>}
        </li>
      ))}
    </ul>
  );
}

/** A code project for the professor: each file under its path. */
function TrailProject({ content }: { content: string }) {
  const files = Object.entries(parseProject(content)).sort(([a], [b]) => a.localeCompare(b));
  if (files.length === 0) return <p className="text-muted">No files.</p>;
  return (
    <div className="flex flex-col gap-2">
      {files.map(([path, code]) => (
        <section key={path} aria-label={path}>
          <p className="font-mono text-footnote font-medium">{path}</p>
          <pre className="overflow-x-auto rounded-lg border border-line bg-surface-muted p-3 font-mono text-footnote">{code}</pre>
        </section>
      ))}
    </div>
  );
}
