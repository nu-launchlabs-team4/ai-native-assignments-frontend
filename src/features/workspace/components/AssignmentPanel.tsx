import type { ReactNode } from "react";

import { DueDate } from "@/components/DueDate";
import { SectionedText } from "@/components/SectionedText";
import { Panel } from "@/components/ui/Panel";

import type { WorkspaceQuestion } from "../types";
import { QuestionList } from "./QuestionList";

interface AssignmentPanelProps {
  /** The overview, as Markdown. */
  instructions: string;
  /** When it's due and what it's worth, shown in a card above the instructions. */
  dueAt?: string | null;
  points?: number | null;
  questions: readonly WorkspaceQuestion[];
  selectedQuestionId: string;
  answeredIds: ReadonlySet<string>;
  /** Questions the tutor's latest feedback names, marked in the list. */
  mentionedIds?: ReadonlySet<string>;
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
  mentionedIds,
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
        {/* Instructions are the panel's main content, so primary text; grey stays for metadata. */}
        <SectionedText text={instructions} className="text-sm leading-6 text-foreground" />
      </div>
      <QuestionList
        questions={questions}
        selectedQuestionId={selectedQuestionId}
        answeredIds={answeredIds}
        mentionedIds={mentionedIds}
        onSelect={onSelectQuestion}
      />
      {footer}
    </Panel>
  );
}
