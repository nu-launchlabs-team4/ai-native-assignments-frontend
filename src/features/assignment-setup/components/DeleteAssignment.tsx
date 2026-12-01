"use client";

import { useRouter } from "next/navigation";
import { useId, useState } from "react";

import { Button } from "@/components/ui/Button";
import { ErrorMessage } from "@/components/ui/ErrorMessage";
import { ApiError } from "@/lib/api";
import { ROUTES } from "@/lib/constants";

import type { AssignmentClient } from "../assignment-client";

interface DeleteAssignmentProps {
  client: AssignmentClient;
  assignmentId: string;
  /** The title the professor types to confirm, as saved. */
  title: string;
  /** Off while a save or publish is running. */
  disabled?: boolean;
}

type Stage = { kind: "idle" } | { kind: "counting" } | { kind: "confirming"; students: number } | { kind: "deleting"; students: number };

const FALLBACK_ERROR = "Couldn't delete the assignment. Try again.";
const FIELD_CLASS =
  "rounded-lg border border-field bg-surface px-3 py-2 text-body text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus";

/** What goes with the assignment, so the professor knows before they confirm. */
export function whatIsDeleted(students: number): string {
  if (students === 0) return "No students have started it, so only the assignment and its questions are deleted.";
  const who = students === 1 ? "1 student" : `${students} students`;
  return `This also deletes the work of ${who}: their answers, tutor chats and trails.`;
}

/**
 * Deleting an assignment, at the bottom of its page. It can't be undone and takes the students'
 * work with it, so it says how much goes and asks for the title before the button works.
 */
export function DeleteAssignment({ client, assignmentId, title, disabled = false }: DeleteAssignmentProps) {
  const router = useRouter();
  const [stage, setStage] = useState<Stage>({ kind: "idle" });
  const [typed, setTyped] = useState("");
  const [error, setError] = useState<string | null>(null);
  const confirmId = useId();
  const expected = title.trim() || "Untitled assignment";
  const matches = typed.trim() === expected;

  async function startConfirming() {
    setError(null);
    setStage({ kind: "counting" });
    try {
      setStage({ kind: "confirming", students: await client.countStudentsWithWork(assignmentId) });
    } catch (caught) {
      setStage({ kind: "idle" });
      setError(caught instanceof ApiError ? caught.message : FALLBACK_ERROR);
    }
  }

  function cancel() {
    setStage({ kind: "idle" });
    setTyped("");
    setError(null);
  }

  async function remove(students: number) {
    setError(null);
    setStage({ kind: "deleting", students });
    try {
      await client.remove(assignmentId);
      router.push(ROUTES.PROFESSOR);
    } catch (caught) {
      setStage({ kind: "confirming", students });
      setError(caught instanceof ApiError ? caught.message : FALLBACK_ERROR);
    }
  }

  return (
    <section aria-labelledby="delete-heading" className="flex flex-col gap-3 rounded-xl border border-line bg-surface p-5">
      <h2 id="delete-heading" className="text-title">
        Delete assignment
      </h2>

      {stage.kind === "confirming" || stage.kind === "deleting" ? (
        <div className="flex flex-col gap-3">
          <p className="text-callout font-medium">
            Delete &ldquo;{expected}&rdquo;? You can&apos;t undo this.
          </p>
          <p className="text-callout">{whatIsDeleted(stage.students)}</p>
          <div className="flex flex-col gap-2">
            <label htmlFor={confirmId} className="text-footnote font-semibold">
              Type the title to confirm: {expected}
            </label>
            <input
              id={confirmId}
              value={typed}
              autoComplete="off"
              spellCheck={false}
              disabled={stage.kind === "deleting"}
              onChange={(event) => setTyped(event.target.value)}
              className={FIELD_CLASS}
            />
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <Button
              variant="destructive"
              disabled={!matches || stage.kind === "deleting"}
              onClick={() => void remove(stage.students)}
            >
              {stage.kind === "deleting" ? "Deleting…" : "Delete assignment"}
            </Button>
            <Button variant="plain" disabled={stage.kind === "deleting"} onClick={cancel}>
              Cancel
            </Button>
          </div>
        </div>
      ) : (
        <div className="flex flex-wrap items-center gap-3">
          <p className="text-callout text-muted">
            Removes the assignment and every student&apos;s work on it. You can&apos;t undo this.
          </p>
          <Button variant="tinted" disabled={disabled || stage.kind === "counting"} onClick={() => void startConfirming()}>
            {stage.kind === "counting" ? "Checking…" : "Delete assignment…"}
          </Button>
        </div>
      )}

      {error && (
        <ErrorMessage role="alert" className="text-callout font-medium">
          {error}
        </ErrorMessage>
      )}
    </section>
  );
}
