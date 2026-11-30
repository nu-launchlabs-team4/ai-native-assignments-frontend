import type { ClipboardEvent, ReactNode } from "react";

import { RichText } from "@/components/RichText";
import { Panel } from "@/components/ui/Panel";
import { ANSWER_TYPE_LABELS, AnswerType } from "@/lib/constants";

import { parseFiles } from "../files";
import { parseGraph } from "../graph";
import { parseProject } from "../project";
import { parseLinks } from "../links";
import type { AnswerFeedback, AnswerFileActions, AnswerTestActions, WorkspaceQuestion } from "../types";
import { AnswerEditor } from "./AnswerEditor";
import { FeedbackPointers } from "./FeedbackPointers";
import { RubricList } from "./RubricList";

interface AnswerPanelProps {
  question: WorkspaceQuestion;
  questionNumber: number;
  answer: string;
  onAnswerChange: (value: string) => void;
  readOnly?: boolean;
  /** A control between the question and the editor, such as the revision's version switch. */
  toolbar?: ReactNode;
  /** Called with the size of each paste into the editor. The text itself is never read on. */
  onPaste?: (characters: number) => void;
  /** Storing and opening files, for file questions. */
  fileActions?: AnswerFileActions;
  /** Running a code project's tests, where the assignment allows it. */
  testActions?: AnswerTestActions;
  /** The tutor's latest pointers into this question's code. */
  feedback?: AnswerFeedback;
}

function countWords(text: string): number {
  const trimmed = text.trim();
  return trimmed === "" ? 0 : trimmed.split(/\s+/).length;
}

function headerMeta(question: WorkspaceQuestion, answer: string): string {
  switch (question.answerType) {
    case AnswerType.CODE:
      return question.fileName;
    case AnswerType.TEXT: {
      const words = countWords(answer);
      return `${words} ${words === 1 ? "word" : "words"}`;
    }
    case AnswerType.MATH:
      return ANSWER_TYPE_LABELS[AnswerType.MATH];
    case AnswerType.LINK: {
      const links = parseLinks(answer);
      const given = question.linkLabels.filter((label) => (links[label] ?? "") !== "").length;
      return `${given} of ${question.linkLabels.length} ${question.linkLabels.length === 1 ? "link" : "links"}`;
    }
    case AnswerType.FILE: {
      const count = parseFiles(answer).length;
      return `${count} ${count === 1 ? "file" : "files"}`;
    }
    case AnswerType.GRAPH: {
      const { nodes, edges } = parseGraph(answer);
      return `${nodes.length} ${nodes.length === 1 ? "node" : "nodes"}, ${edges.length} ${edges.length === 1 ? "arrow" : "arrows"}`;
    }
    case AnswerType.CODE_PROJECT: {
      const count = Object.keys(parseProject(answer)).length;
      return `${count} ${count === 1 ? "file" : "files"}`;
    }
  }
}

/** Middle pane: the selected question and the editor for its answer. */
export function AnswerPanel({
  question,
  questionNumber,
  answer,
  onAnswerChange,
  readOnly = false,
  toolbar,
  onPaste,
  fileActions,
  testActions,
  feedback,
}: AnswerPanelProps) {
  function handlePaste(event: ClipboardEvent<HTMLDivElement>) {
    if (!readOnly) onPaste?.(event.clipboardData.getData("text/plain").length);
  }

  return (
    <Panel
      title={`Question ${questionNumber}`}
      headingId="workspace-answer"
      meta={<span className={question.answerType === AnswerType.CODE ? "font-mono" : undefined}>{headerMeta(question, answer)}</span>}
      bodyClassName="flex flex-col"
      className="min-h-96 lg:min-h-0"
    >
      <div className="flex flex-col gap-2 border-b border-line p-4">
        <RichText text={question.prompt} className="text-sm leading-6" />
        {question.rubric && question.rubric.length > 0 && <RubricList rubric={question.rubric} />}
      </div>
      {toolbar && <div className="border-b border-line px-4 py-2">{toolbar}</div>}
      {feedback && feedback.locations.length > 0 && (
        <FeedbackPointers locations={feedback.locations} onReveal={feedback.onReveal} />
      )}
      {/* Capture, so pastes into Monaco's and MathLive's own inputs are seen too. */}
      <div className="min-h-0 flex-1" onPasteCapture={handlePaste}>
        <AnswerEditor
          question={question}
          value={answer}
          ariaLabel={`Your answer to question ${questionNumber}`}
          onChange={onAnswerChange}
          readOnly={readOnly}
          fileActions={fileActions}
          testActions={testActions}
          feedback={feedback}
        />
      </div>
    </Panel>
  );
}
