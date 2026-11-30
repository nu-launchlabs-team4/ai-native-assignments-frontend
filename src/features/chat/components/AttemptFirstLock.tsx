import { Button } from "@/components/ui/Button";

import { LockIcon } from "./ChatLocked";

interface AttemptFirstLockProps {
  /** Opens the Assignment panel at Submit attempt. Absent where there's no attempt form to go to. */
  onGoToSubmit?: () => void;
}

const WHAT_THE_TUTOR_DOES = [
  "Gives hints and asks questions that point you in the right direction",
  "Helps you check your attempt and find what to improve",
  "Never writes the full solution for you",
];

/**
 * The tutor panel during step 1. The lock is on purpose: the student's own attempt goes on
 * record first, then the tutor helps them check and improve it. Says so, so it doesn't look broken.
 */
export function AttemptFirstLock({ onGoToSubmit }: AttemptFirstLockProps) {
  return (
    <section
      aria-labelledby="attempt-first-lock"
      className="flex flex-1 flex-col justify-center gap-4 p-2 text-callout"
    >
      <div className="flex flex-col items-start gap-2">
        <LockIcon />
        <h3 id="attempt-first-lock" className="text-headline">
          The tutor opens after your attempt
        </h3>
        <p className="text-muted">
          Work out your own answers first, so your thinking is on record. Then the tutor helps you check and
          improve them.
        </p>
      </div>

      <div className="flex flex-col gap-2">
        <p>
          It unlocks when you select <strong className="font-semibold">Submit attempt</strong>, under the
          questions in the Assignment panel.
        </p>
        {onGoToSubmit && (
          <Button variant="tinted" onClick={onGoToSubmit} className="self-start">
            Go to Submit attempt
          </Button>
        )}
      </div>

      <div className="flex flex-col gap-1">
        <h4 className="font-semibold">Once it opens, the tutor</h4>
        <ul className="flex list-disc flex-col gap-1 pl-5 text-muted">
          {WHAT_THE_TUTOR_DOES.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
      </div>
    </section>
  );
}
