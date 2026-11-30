"use client";

import type { OnMount } from "@monaco-editor/react";
import dynamic from "next/dynamic";
import { useEffect, useState } from "react";

import { plexMono } from "@/lib/fonts";
import { useTheme } from "@/lib/theme";

import { type EditorHighlight, revealLines, useFeedbackDecorations } from "../use-feedback-decorations";

type Editor = Parameters<OnMount>[0];
type Monaco = Parameters<OnMount>[1];

/** Asks the editor to scroll to these lines. A new `request` number repeats the same lines. */
export interface RevealRequest {
  startLine: number;
  endLine: number;
  request: number;
}

// Monaco measures character widths to place the cursor, so it needs the font's real
// name (not a CSS variable) and a re-measure once the font has loaded.
const remeasureWhenFontsLoad: OnMount = (_editor, monaco) => {
  void document.fonts.ready.then(() => monaco.editor.remeasureFonts());
};

// Monaco needs the browser, so it never renders on the server.
// @monaco-editor/react loads the editor itself from a CDN on first use.
const MonacoEditor = dynamic(() => import("@monaco-editor/react"), {
  ssr: false,
  loading: () => <EditorLoading />,
});

function EditorLoading() {
  return (
    <div role="status" className="flex h-full items-center justify-center text-sm text-muted">
      Loading editor…
    </div>
  );
}

interface CodeEditorProps {
  value: string;
  /** Monaco language id, such as "python". */
  language: string;
  /** Accessible name for the editor's text area. */
  ariaLabel: string;
  onChange?: (value: string) => void;
  readOnly?: boolean;
  /** The lines the tutor's latest feedback points to. */
  highlights?: readonly EditorHighlight[];
  /** Called when the student edits a highlighted range, with that highlight's key. */
  onHighlightEdited?: (key: string) => void;
  reveal?: RevealRequest | null;
}

/** Code editor for the student's work. */
export function CodeEditor({
  value,
  language,
  ariaLabel,
  onChange,
  readOnly = false,
  highlights = [],
  onHighlightEdited,
  reveal = null,
}: CodeEditorProps) {
  const theme = useTheme();
  const [mounted, setMounted] = useState<{ editor: Editor; monaco: Monaco } | null>(null);
  useFeedbackDecorations(mounted?.editor ?? null, mounted?.monaco ?? null, highlights, onHighlightEdited);

  // Keyed on the request number, so a re-render never scrolls or takes focus again.
  const revealRequest = reveal?.request ?? null;
  const revealStart = reveal?.startLine ?? 0;
  const revealEnd = reveal?.endLine ?? 0;
  useEffect(() => {
    if (mounted && revealRequest !== null) revealLines(mounted.editor, mounted.monaco, revealStart, revealEnd);
  }, [mounted, revealRequest, revealStart, revealEnd]);

  const onMount: OnMount = (editor, monaco) => {
    remeasureWhenFontsLoad(editor, monaco);
    setMounted({ editor, monaco });
  };

  return (
    // Monaco sizes itself to its parent, so give it a box with a definite size.
    <div className="relative h-full min-h-80 lg:min-h-0">
      <div className="absolute inset-0">
        <MonacoEditor
          height="100%"
          theme={theme === "dark" ? "vs-dark" : "light"}
          language={language}
          value={value}
          onChange={(next) => onChange?.(next ?? "")}
          onMount={onMount}
          options={{
            ariaLabel,
            automaticLayout: true,
            fontFamily: plexMono.style.fontFamily,
            fontSize: 14,
            minimap: { enabled: false },
            readOnly,
            scrollBeyondLastLine: false,
            tabSize: 4,
          }}
        />
      </div>
    </div>
  );
}
