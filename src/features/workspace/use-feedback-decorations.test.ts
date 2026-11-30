import { renderHook } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { type EditorHighlight, useFeedbackDecorations } from "./use-feedback-decorations";

// Just enough of Monaco's editor to see what the hook asks of it.
function fakeMonaco() {
  let onChange: ((event: { changes: { range: { startLineNumber: number; endLineNumber: number } }[] }) => void) | null =
    null;
  const ranges: { startLineNumber: number; endLineNumber: number }[] = [];
  const collection = { getRange: (index: number) => ranges[index] ?? null, clear: vi.fn() };
  const editor = {
    createDecorationsCollection: vi.fn((decorations: { range: { startLineNumber: number; endLineNumber: number } }[]) => {
      ranges.splice(0, ranges.length, ...decorations.map((decoration) => decoration.range));
      return collection;
    }),
    updateOptions: vi.fn(),
    onDidChangeModelContent: vi.fn((listener: typeof onChange) => {
      onChange = listener;
      return { dispose: vi.fn() };
    }),
  };
  // Monaco's Range takes (startLine, startColumn, endLine, endColumn); only the lines matter here.
  class Range {
    readonly startLineNumber: number;
    readonly endLineNumber: number;
    constructor(...position: number[]) {
      [this.startLineNumber, , this.endLineNumber] = position;
    }
  }
  const monaco = { Range, editor: { TrackedRangeStickiness: { NeverGrowsWhenTypingAtEdges: 1 } } };
  const edit = (start: number, end: number) =>
    onChange?.({ changes: [{ range: { startLineNumber: start, endLineNumber: end } }] });
  return { editor, monaco, collection, edit };
}

const HIGHLIGHTS: EditorHighlight[] = [
  { key: "a", startLine: 3, endLine: 4, note: "Check the empty string here" },
  { key: "b", startLine: 8, endLine: 8, note: "What does this return?" },
];

describe("useFeedbackDecorations", () => {
  it("marks each range with a line highlight, a margin marker and the note on hover", () => {
    const { editor, monaco } = fakeMonaco();
    renderHook(() => useFeedbackDecorations(editor as never, monaco as never, HIGHLIGHTS));

    const [decorations] = editor.createDecorationsCollection.mock.calls[0];
    expect(decorations[0]).toMatchObject({
      range: { startLineNumber: 3, endLineNumber: 4 },
      options: { isWholeLine: true, className: "feedback-line", glyphMarginClassName: "feedback-marker", hoverMessage: { value: "Check the empty string here" } },
    });
    expect(editor.updateOptions).toHaveBeenCalledWith({ glyphMargin: true });
  });

  it("reports an edit inside a marked range, and not one elsewhere", () => {
    const { editor, monaco, edit } = fakeMonaco();
    const onEdited = vi.fn();
    renderHook(() => useFeedbackDecorations(editor as never, monaco as never, HIGHLIGHTS, onEdited));

    edit(10, 10);
    expect(onEdited).not.toHaveBeenCalled();
    edit(4, 4);
    expect(onEdited).toHaveBeenCalledWith("a");
  });

  it("removes the marks when the highlights go", () => {
    const { editor, monaco, collection } = fakeMonaco();
    const { rerender } = renderHook(({ highlights }) => useFeedbackDecorations(editor as never, monaco as never, highlights), {
      initialProps: { highlights: HIGHLIGHTS },
    });

    rerender({ highlights: [] });

    expect(collection.clear).toHaveBeenCalled();
    expect(editor.updateOptions).toHaveBeenLastCalledWith({ glyphMargin: false });
  });

  it("does nothing until the editor has loaded", () => {
    expect(() => renderHook(() => useFeedbackDecorations(null, null, HIGHLIGHTS))).not.toThrow();
  });
});
