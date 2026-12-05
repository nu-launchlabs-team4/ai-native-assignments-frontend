"use client";

import { type CSSProperties, useEffect } from "react";

import type { SelectedPassage } from "../selection";

const GAP = 8;
const WIDTH = 104;
const HEIGHT = 36;

interface AskAiButtonProps {
  passage: SelectedPassage;
  onAsk: () => void;
  /** Escape: the student changed their mind. */
  onDismiss: () => void;
}

/** Where the button goes: just below the selection, or above it near the bottom of the screen. */
export function askButtonPosition(rect: SelectedPassage["rect"], viewport: { width: number; height: number }) {
  const below = rect.bottom + GAP;
  const top = below + HEIGHT > viewport.height ? Math.max(rect.top - GAP - HEIGHT, GAP) : below;
  const left = Math.min(Math.max(rect.left, GAP), viewport.width - WIDTH - GAP);
  return { top, left };
}

/**
 * The floating "Ask AI" button beside a selected passage. Pressing it doesn't clear the
 * selection (the mouse-down is held back), so the passage is still there to send.
 */
export function AskAiButton({ passage, onAsk, onDismiss }: AskAiButtonProps) {
  useEffect(() => {
    const dismiss = (event: KeyboardEvent) => {
      if (event.key === "Escape") onDismiss();
    };
    document.addEventListener("keydown", dismiss);
    return () => document.removeEventListener("keydown", dismiss);
  }, [onDismiss]);

  const { top, left } = askButtonPosition(passage.rect, { width: window.innerWidth, height: window.innerHeight });
  // The selection moves on screen, so its place is a CSS variable, as WorkspaceShell's widths are.
  const place = { "--ask-top": `${top}px`, "--ask-left": `${left}px` } as CSSProperties;

  return (
    <button
      type="button"
      style={place}
      onMouseDown={(event) => event.preventDefault()}
      onClick={onAsk}
      className="fixed top-[var(--ask-top)] left-[var(--ask-left)] z-40 inline-flex h-9 items-center gap-1.5 rounded-full bg-accent px-3.5 text-callout font-medium text-accent-foreground shadow-lg ring-1 ring-line transition hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus active:scale-[0.97] motion-reduce:transition-none pointer-coarse:min-h-11"
    >
      {/* A spark: the tutor. Decorative, the label says what it does. */}
      <svg aria-hidden="true" viewBox="0 0 24 24" className="size-4" fill="currentColor">
        <path d="M12 2l1.9 5.6L19.5 9.5l-5.6 1.9L12 17l-1.9-5.6L4.5 9.5l5.6-1.9zM19 14l.9 2.6 2.6.9-2.6.9L19 21l-.9-2.6-2.6-.9 2.6-.9z" />
      </svg>
      Ask AI
    </button>
  );
}
