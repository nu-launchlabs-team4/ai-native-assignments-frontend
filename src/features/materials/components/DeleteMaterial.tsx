"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

import { Button } from "@/components/ui/Button";
import { ErrorMessage } from "@/components/ui/ErrorMessage";
import { ApiError } from "@/lib/api";
import { courseMaterialsRoute } from "@/lib/constants";

import type { MaterialsClient } from "../materials-client";

const FALLBACK_ERROR = "Couldn't delete the material. Try again.";

interface DeleteMaterialProps {
  client: Pick<MaterialsClient, "remove">;
  materialId: string;
  courseId: string;
  title: string;
  disabled?: boolean;
}

/** Deleting a material, at the bottom of its page. It asks once more, since it can't be undone. */
export function DeleteMaterial({ client, materialId, courseId, title, disabled = false }: DeleteMaterialProps) {
  const router = useRouter();
  const [confirming, setConfirming] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function remove() {
    setDeleting(true);
    setError(null);
    try {
      await client.remove(materialId);
      router.push(courseMaterialsRoute(courseId));
    } catch (caught) {
      setDeleting(false);
      setError(caught instanceof ApiError ? caught.message : FALLBACK_ERROR);
    }
  }

  return (
    <section aria-labelledby="delete-material-heading" className="flex flex-col gap-3 rounded-xl border border-line bg-surface p-5">
      <h2 id="delete-material-heading" className="text-title">
        Delete material
      </h2>
      {confirming ? (
        <div className="flex flex-wrap items-center gap-3">
          <p className="text-callout font-medium">
            Delete &ldquo;{title.trim() || "this material"}&rdquo;? Students lose it and their questions about it. You
            can&apos;t undo this.
          </p>
          <Button variant="destructive" disabled={deleting} onClick={() => void remove()}>
            {deleting ? "Deleting…" : "Yes, delete"}
          </Button>
          <Button variant="plain" disabled={deleting} onClick={() => setConfirming(false)}>
            Cancel
          </Button>
        </div>
      ) : (
        <div className="flex flex-wrap items-center gap-3">
          <p className="text-callout text-muted">Removes the material, its PDF and students&apos; questions about it.</p>
          <Button variant="tinted" disabled={disabled} onClick={() => setConfirming(true)}>
            Delete material…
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
