import type { OnMount } from "@monaco-editor/react";
import { useEffect, useRef } from "react";

import { locationKey, touchesLines } from "@/features/chat/feedback-locations";
import type { FeedbackLocation } from "@/features/chat/types";

type Editor = Parameters<OnMount>[0];
type Monaco = Parameters<OnMount>[1];

/** A range of lines the tutor's latest feedback points to, with its note. */
export interface EditorHighlight {
  key: string;
  startLine: number;
  endLine: number;
  note: string;
}

/** A location from the tutor, as the editor draws it. */
export function toHighlight(location: FeedbackLocation): EditorHighlight {
  return { key: locationKey(location), startLine: location.start_line, endLine: location.end_line, note: location.note };
}

/**
 * Marks the tutor's pointers in a Monaco editor: a soft highlight on the lines and a marker
 * in the margin, with the note on hover. Only the place is marked, never a change. Editing
 * a marked range tells `onEdited`, so that highlight can go: the student has acted on it.
 */
export function useFeedbackDecorations(
  editor: Editor | null,
  monaco: Monaco | null,
  highlights: readonly EditorHighlight[],
  onEdited?: (key: string) => void,
): void {
  const onEditedRef = useRef(onEdited);
  useEffect(() => {
    onEditedRef.current = onEdited;
  }, [onEdited]);

  // Redraw only when the set of highlights changes, not on every render.
  const signature = highlights.map((highlight) => `${highlight.key}=${highlight.note}`).join("|");
  const highlightsRef = useRef(highlights);
  useEffect(() => {
    highlightsRef.current = highlights;
  }, [highlights]);

  useEffect(() => {
    if (!editor || !monaco) return;
    const current = highlightsRef.current;
    const collection = editor.createDecorationsCollection(
      current.map((highlight) => ({
        range: new monaco.Range(highlight.startLine, 1, highlight.endLine, 1),
        options: {
          isWholeLine: true,
          className: "feedback-line",
          glyphMarginClassName: "feedback-marker",
          // Plain Markdown from the model: Monaco doesn't trust it, so links and HTML don't run.
          glyphMarginHoverMessage: { value: highlight.note },
          hoverMessage: { value: highlight.note },
          stickiness: monaco.editor.TrackedRangeStickiness.NeverGrowsWhenTypingAtEdges,
        },
      })),
    );
    editor.updateOptions({ glyphMargin: current.length > 0 });

    const listener = editor.onDidChangeModelContent((event) => {
      current.forEach((highlight, index) => {
        const range = collection.getRange(index);
        if (!range) return;
        const edited = event.changes.some((change) =>
          touchesLines(change.range.startLineNumber, change.range.endLineNumber, range.startLineNumber, range.endLineNumber),
        );
        if (edited) onEditedRef.current?.(highlight.key);
      });
    });

    return () => {
      listener.dispose();
      collection.clear();
    };
  }, [editor, monaco, signature]);
}

/** Scrolls the editor to a range of lines, puts the cursor there and focuses it. */
export function revealLines(editor: Editor, monaco: Monaco, startLine: number, endLine: number): void {
  editor.revealLinesInCenter(startLine, endLine);
  editor.setSelection(new monaco.Range(startLine, 1, startLine, 1));
  editor.focus();
}
