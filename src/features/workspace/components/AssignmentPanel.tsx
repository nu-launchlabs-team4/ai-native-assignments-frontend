import type { ReactNode } from "react";

import { DueDate } from "@/components/DueDate";
import { Panel } from "@/components/ui/Panel";

import type { WorkspaceQuestion } from "../types";
import { QuestionList } from "./QuestionList";

interface AssignmentPanelProps {
  instructions: readonly string[];
  /** When it's due and what it's worth, shown in a card above the instructions. */
  dueAt?: string | null;
  points?: number | null;
  questions: readonly WorkspaceQuestion[];
  selectedQuestionId: string;
  answeredIds: ReadonlySet<string>;
  onSelectQuestion: (questionId: string) => void;
  /** Shown under the question list, such as the finish-attempt form. */
  footer?: ReactNode;
}

/** Left pane: the assignment overview, its list of questions, and the footer. */
export function AssignmentPanel({
  instructions,
  dueAt = null,
  points = null,
  questions,
  selectedQuestionId,
  answeredIds,
  onSelectQuestion,
  footer,
}: AssignmentPanelProps) {
  return (
    <Panel title="Assignment" headingId="workspace-assignment" bodyClassName="flex flex-col">
      <div className="flex flex-col gap-3 p-4">
        {(dueAt || points !== null) && (
          <section aria-label="Assignment details" className="rounded-lg border border-line bg-surface-muted px-3 py-2">
            <dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-3 gap-y-1 text-sm leading-6">
              {dueAt && (
                <>
                  <dt className="font-medium">Due</dt>
                  <dd>
                    <DueDate iso={dueAt} layout="stacked" />
                  </dd>
                </>
              )}
              {points !== null && (
                <>
                  <dt className="font-medium">Points</dt>
                  <dd>{points}</dd>
                </>
              )}
            </dl>
          </section>
        )}
        {instructions.map((paragraph, index) => (
          // Paragraphs are static text that never reorders, so the index is a stable key.
          <p key={index} className="text-sm leading-6 text-muted">
            {paragraph}
          </p>
        ))}
      </div>
      <QuestionList
        questions={questions}
        selectedQuestionId={selectedQuestionId}
        answeredIds={answeredIds}
        onSelect={onSelectQuestion}
      />
      {footer}
    </Panel>
  );
}
