import { AnswerType } from "@/lib/constants";

import type { AnswerFeedback, AnswerFileActions, AnswerTestActions, WorkspaceQuestion } from "../types";
import { toHighlight } from "../use-feedback-decorations";
import { CodeEditor } from "./CodeEditor";
import { CodeProjectAnswer } from "./CodeProjectAnswer";
import { FileAnswer } from "./FileAnswer";
import { GraphAnswer } from "./GraphAnswer";
import { LinkAnswer } from "./LinkAnswer";
import { MathAnswer } from "./MathAnswer";
import { TextAnswer } from "./TextAnswer";

interface AnswerEditorProps {
  question: WorkspaceQuestion;
  value: string;
  ariaLabel: string;
  onChange: (value: string) => void;
  /** After the attempt is submitted, answers can be read but not changed. */
  readOnly?: boolean;
  /** Storing and opening files, for file questions. */
  fileActions?: AnswerFileActions;
  /** Running a code project's tests. Left out where tests can't run, such as after submitting. */
  testActions?: AnswerTestActions;
  /** The tutor's pointers into a code answer. */
  feedback?: AnswerFeedback;
}

/** Shows the right editor for the question's answer type. */
export function AnswerEditor({
  question,
  value,
  ariaLabel,
  onChange,
  readOnly = false,
  fileActions,
  testActions,
  feedback,
}: AnswerEditorProps) {
  switch (question.answerType) {
    case AnswerType.CODE:
      return (
        <CodeEditor
          value={value}
          language={question.language}
          ariaLabel={ariaLabel}
          onChange={onChange}
          readOnly={readOnly}
          highlights={feedback?.locations.map(toHighlight)}
          onHighlightEdited={feedback?.onEdited}
          reveal={
            feedback?.reveal
              ? {
                  startLine: feedback.reveal.location.start_line,
                  endLine: feedback.reveal.location.end_line,
                  request: feedback.reveal.request,
                }
              : null
          }
        />
      );
    case AnswerType.TEXT:
      return <TextAnswer value={value} ariaLabel={ariaLabel} onChange={onChange} readOnly={readOnly} />;
    case AnswerType.MATH:
      return <MathAnswer value={value} ariaLabel={ariaLabel} onChange={onChange} readOnly={readOnly} />;
    case AnswerType.LINK:
      return (
        <LinkAnswer
          labels={question.linkLabels}
          value={value}
          ariaLabel={ariaLabel}
          onChange={onChange}
          readOnly={readOnly}
        />
      );
    case AnswerType.FILE:
      return fileActions ? (
        <FileAnswer
          questionId={question.id}
          value={value}
          ariaLabel={ariaLabel}
          onChange={onChange}
          actions={fileActions}
          readOnly={readOnly}
        />
      ) : null;
    case AnswerType.GRAPH:
      return <GraphAnswer value={value} ariaLabel={ariaLabel} onChange={onChange} readOnly={readOnly} />;
    case AnswerType.CODE_PROJECT:
      return (
        <CodeProjectAnswer
          value={value}
          ariaLabel={ariaLabel}
          onChange={onChange}
          language={question.language}
          starterFiles={question.starterFiles}
          readOnly={readOnly}
          feedback={feedback}
          tests={question.canRunTests && testActions ? { questionId: question.id, actions: testActions } : undefined}
        />
      );
  }
}
