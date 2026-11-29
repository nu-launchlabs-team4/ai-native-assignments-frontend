import { Button } from "@/components/ui/Button";
import { ROUTES } from "@/lib/constants";

import { ReviewLayout } from "./ReviewLayout";

interface ReviewProblemProps {
  /** What the screen shows, such as "Work sessions". */
  eyebrow: string;
  /** "not-found" for someone else's or a missing item; otherwise the error to show. */
  problem: { kind: "not-found"; title: string } | { kind: "error"; message: string };
  onRetry: () => void;
}

/** A review screen that couldn't load: not found, or an error with Try again. */
export function ReviewProblem({ eyebrow, problem, onRetry }: ReviewProblemProps) {
  if (problem.kind === "not-found") {
    return (
      <ReviewLayout backHref={ROUTES.PROFESSOR} backLabel="Professor dashboard" eyebrow={eyebrow} title={problem.title}>
        <p className="text-body text-muted">It may have been deleted, or it belongs to another professor&apos;s course.</p>
      </ReviewLayout>
    );
  }
  return (
    <ReviewLayout backHref={ROUTES.PROFESSOR} backLabel="Professor dashboard" eyebrow={eyebrow} title={eyebrow}>
      <div role="alert" className="flex flex-col items-start gap-3">
        <p className="text-body">{problem.message}</p>
        <Button variant="tinted" onClick={onRetry}>
          Try again
        </Button>
      </div>
    </ReviewLayout>
  );
}
