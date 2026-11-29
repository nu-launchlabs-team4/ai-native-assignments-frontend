import { Button } from "@/components/ui/Button";

/** Says the answers start from the student's own work on the assignment this one builds on. */
export function StartedFromNote({ onDismiss }: { onDismiss: () => void }) {
  return (
    <aside
      aria-labelledby="started-from-note"
      className="flex shrink-0 flex-wrap items-center gap-x-4 gap-y-2 border-b border-line bg-surface px-4 py-2 text-sm"
    >
      <p className="min-w-0 flex-1">
        <span id="started-from-note" className="font-semibold">
          Picking up from your last assignment.{" "}
        </span>
        <span className="text-muted">
          This one builds on it, so your submitted answers are filled in where the questions match. Change them as
          much as you need.
        </span>
      </p>
      <Button variant="plain" size="small" onClick={onDismiss}>
        Got it
      </Button>
    </aside>
  );
}
