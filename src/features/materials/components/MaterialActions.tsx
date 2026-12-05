"use client";

import { useState } from "react";

import { Button } from "@/components/ui/Button";
import { ErrorMessage } from "@/components/ui/ErrorMessage";

export type MaterialAction = "save" | "publish";

interface MaterialActionsProps {
  pending: MaterialAction | null;
  published: boolean;
  /** The result of the last save or publish, read to screen readers too. */
  notice: string | null;
  error: string | null;
  onSave: () => void;
  onPublish: () => void;
}

/** Save and Publish. Publishing asks once more first, since students see the material at once. */
export function MaterialActions({ pending, published, notice, error, onSave, onPublish }: MaterialActionsProps) {
  const [confirming, setConfirming] = useState(false);
  const busy = pending !== null;

  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
      <div className="flex flex-wrap items-center gap-3">
        {confirming ? (
          <>
            <p className="text-callout font-medium">Publish now? Students in this course can read it straight away.</p>
            <Button
              onClick={() => {
                setConfirming(false);
                onPublish();
              }}
            >
              Yes, publish
            </Button>
            <Button variant="plain" onClick={() => setConfirming(false)}>
              Cancel
            </Button>
          </>
        ) : (
          <>
            <Button variant={published ? "filled" : "tinted"} disabled={busy} onClick={onSave}>
              {pending === "save" ? "Saving…" : published ? "Save changes" : "Save draft"}
            </Button>
            {published ? (
              <p className="text-callout font-medium text-success">Published</p>
            ) : (
              <Button disabled={busy} onClick={() => setConfirming(true)}>
                {pending === "publish" ? "Publishing…" : "Publish"}
              </Button>
            )}
          </>
        )}
      </div>
      <p role="status" className="text-callout text-muted">
        {notice ?? ""}
      </p>
      {error && (
        <ErrorMessage role="alert" className="text-callout font-medium">
          {error}
        </ErrorMessage>
      )}
    </div>
  );
}
