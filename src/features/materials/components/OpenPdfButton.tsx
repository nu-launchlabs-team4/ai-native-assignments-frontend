"use client";

import { useState } from "react";

import { Button, type ButtonSize, type ButtonVariant } from "@/components/ui/Button";
import { ErrorMessage } from "@/components/ui/ErrorMessage";
import { ApiError } from "@/lib/api";

const FALLBACK_ERROR = "Couldn't open the PDF. Try again.";

interface OpenPdfButtonProps {
  variant?: ButtonVariant;
  size?: ButtonSize;
  /** Gets a short-lived link to the PDF. */
  link: () => Promise<string>;
  label?: string;
}

/** Opens the material's original PDF in a new tab, through a link that works for a few minutes. */
export function OpenPdfButton({ link, label = "Open original PDF", variant = "tinted", size = "regular" }: OpenPdfButtonProps) {
  const [opening, setOpening] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function open() {
    setOpening(true);
    setError(null);
    try {
      window.open(await link(), "_blank", "noopener,noreferrer");
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : FALLBACK_ERROR);
    } finally {
      setOpening(false);
    }
  }

  return (
    <div className="flex flex-col items-start gap-1">
      <Button variant={variant} size={size} disabled={opening} onClick={() => void open()}>
        {opening ? "Opening…" : label}
        <span className="sr-only"> (opens in a new tab)</span>
      </Button>
      {error && (
        <ErrorMessage role="alert" className="text-footnote">
          {error}
        </ErrorMessage>
      )}
    </div>
  );
}
