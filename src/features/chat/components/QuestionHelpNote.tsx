import { Button } from "@/components/ui/Button";

interface QuestionHelpNoteProps {
  /** Sends a starter question. Absent once the conversation has begun. */
  onAsk?: (question: string) => void;
  /** Opens the Assignment panel at Submit attempt, for feedback on the work. */
  onGoToSubmit?: () => void;
}

/** Starter questions for a student who doesn't yet understand what's being asked. */
export const STARTER_QUESTIONS = ["Summarize Question 1", "What does Question 1 ask for?"] as const;

/**
 * Heads the tutor panel during step 1, when the professor allows question help. Says what the
 * tutor does now (explains the questions) and what it doesn't (see or judge the work), so the
 * student knows feedback comes after their attempt.
 */
export function QuestionHelpNote({ onAsk, onGoToSubmit }: QuestionHelpNoteProps) {
  return (
    <section aria-labelledby="question-help-note" className="flex flex-col gap-2 rounded-lg bg-surface-muted p-3 text-callout">
      <h3 id="question-help-note" className="font-semibold">
        Questions only, until your attempt
      </h3>
      <p className="text-muted">
        The tutor can explain what a question asks. It can&apos;t see your work yet, and it won&apos;t help you solve it.
      </p>
      {onAsk && (
        <div className="flex flex-wrap gap-2">
          {STARTER_QUESTIONS.map((question) => (
            <Button key={question} variant="tinted" size="small" onClick={() => onAsk(question)}>
              {question}
            </Button>
          ))}
        </div>
      )}
      <p className="text-muted">
        For feedback on your answers, select <strong className="font-semibold text-foreground">Submit attempt</strong>.
        {onGoToSubmit && (
          <>
            {" "}
            <Button variant="plain" size="small" onClick={onGoToSubmit} className="-ml-1 px-1">
              Go to Submit attempt
            </Button>
          </>
        )}
      </p>
    </section>
  );
}
