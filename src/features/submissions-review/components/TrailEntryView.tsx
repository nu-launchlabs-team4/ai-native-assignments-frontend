import type { ReactNode } from "react";

import { GraphDrawing } from "@/features/workspace/components/GraphDrawing";
import { parseFiles } from "@/features/workspace/files";
import { parseGraph } from "@/features/workspace/graph";
import { parseProject } from "@/features/workspace/project";
import { parseLinks } from "@/features/workspace/links";
import { AnswerType, ChatRole, CONFIDENCE_MAX, EVALUATION_VERDICT_LABELS, Step, STEP_LABELS } from "@/lib/constants";

import { type TrailAnswer, type TrailEntry, TrailEntryKind } from "../types";
import { LocalTime } from "./LocalTime";
import { RevisionDiff } from "./RevisionDiff";

/** One entry in the trail: a heading, its step and time, and what the student or AI wrote. */
export function TrailEntryView({ entry }: { entry: TrailEntry }) {
  const { title, step, body } = describe(entry);
  const headingId = `trail-${entry.id}`;

  return (
    <article aria-labelledby={headingId} className="flex flex-col gap-2 rounded-xl border border-line bg-surface p-5">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 id={headingId} className="text-headline">
          {title}
        </h2>
        <p className="text-footnote text-muted">
          {STEP_LABELS[step]} step · <LocalTime iso={entry.created_at} />
        </p>
      </div>
      <div className="text-body">{body}</div>
    </article>
  );
}

function describe(entry: TrailEntry): { title: string; step: Step; body: ReactNode } {
  switch (entry.kind) {
    case TrailEntryKind.ATTEMPT:
      return {
        title: "First attempt",
        step: Step.ATTEMPT,
        body: (
          <div className="flex flex-col gap-3">
            <p>
              <span className="font-medium">Approach:</span> {entry.approach_note}
            </p>
            <p className="text-callout text-muted">
              Confidence before AI feedback: {entry.confidence} of {CONFIDENCE_MAX}
            </p>
            {entry.answers.map((answer) => (
              <Answer key={answer.question_number} answer={answer} />
            ))}
          </div>
        ),
      };
    case TrailEntryKind.CHAT:
      return {
        title: chatTitle(entry.role, entry.step),
        step: entry.step,
        body: <p className="whitespace-pre-wrap">{entry.content}</p>,
      };
    case TrailEntryKind.EVALUATION:
      return {
        title: `Judged the AI's feedback as ${EVALUATION_VERDICT_LABELS[entry.verdict].toLowerCase()}`,
        step: Step.EVALUATE,
        body: (
          <div className="flex flex-col gap-2">
            <p>{entry.reasoning}</p>
            <p>
              <span className="font-medium">Test case:</span> <code className="font-mono text-footnote">{entry.test_case}</code>
            </p>
          </div>
        ),
      };
    case TrailEntryKind.REVISION:
      return { title: "Revised the attempt", step: Step.REVISE, body: <RevisionDiff answers={entry.answers} /> };
    case TrailEntryKind.INTERVIEW:
      return {
        title: `Interview: ${entry.question}`,
        step: Step.EXPLAIN,
        body: <p className="whitespace-pre-wrap">{entry.answer}</p>,
      };
    case TrailEntryKind.DECLARATION:
      return { title: "Declared what the AI contributed", step: Step.EXPLAIN, body: <p>{entry.text}</p> };
    default: {
      // TypeScript flags this line if a new entry kind is added without a case above.
      const unhandled: never = entry;
      return unhandled;
    }
  }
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
        <pre className="overflow-x-auto rounded-lg border border-line bg-surface-muted p-3 font-mono text-footnote">{answer.content}</pre>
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

/** Before the attempt the tutor only explained the questions; the professor sees which is which. */
function chatTitle(role: ChatRole, step: Step): string {
  if (step === Step.ATTEMPT) {
    return role === ChatRole.STUDENT
      ? "Student asked about the questions, before the attempt"
      : "AI tutor explained the question";
  }
  return role === ChatRole.STUDENT ? "Student asked the AI tutor" : "AI tutor replied";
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
