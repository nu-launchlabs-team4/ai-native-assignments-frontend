"use client";

import { type RefObject, useCallback, useEffect, useState } from "react";

import { readSelection, type SelectedPassage } from "./selection";

/**
 * The passage the student has selected inside `containerRef`, kept up to date as the selection
 * changes or the page scrolls. It's null while the mouse is still down, so the Ask AI button
 * waits until the student lets go. `clear` drops the selection.
 */
export function useTextSelection(containerRef: RefObject<HTMLElement | null>) {
  const [passage, setPassage] = useState<SelectedPassage | null>(null);
  const [pressing, setPressing] = useState(false);

  useEffect(() => {
    const update = () => setPassage(readSelection(containerRef.current, document.getSelection()));
    const press = (event: PointerEvent) => {
      if (containerRef.current?.contains(event.target as Node)) setPressing(true);
    };
    const release = () => {
      setPressing(false);
      update();
    };
    document.addEventListener("selectionchange", update);
    document.addEventListener("pointerdown", press);
    document.addEventListener("pointerup", release);
    // Capture, so scrolling the reader's own pane moves the button with the text.
    document.addEventListener("scroll", update, true);
    return () => {
      document.removeEventListener("selectionchange", update);
      document.removeEventListener("pointerdown", press);
      document.removeEventListener("pointerup", release);
      document.removeEventListener("scroll", update, true);
    };
  }, [containerRef]);

  const clear = useCallback(() => {
    document.getSelection()?.removeAllRanges();
    setPassage(null);
  }, []);

  return { passage: pressing ? null : passage, clear };
}
