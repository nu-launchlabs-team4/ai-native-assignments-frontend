"use client";

import { type FormEvent, useId, useState } from "react";

import { Button } from "@/components/ui/Button";
import { ErrorMessage } from "@/components/ui/ErrorMessage";
import { MAX_PROJECT_PATH_CHARS } from "@/lib/constants";

import { languageForPath, parseProject, pathProblem, serializeProject, type StarterFile } from "../project";
import type { AnswerFeedback, AnswerTestActions } from "../types";
import { toHighlight } from "../use-feedback-decorations";
import { CodeEditor } from "./CodeEditor";
import { TestRunPanel } from "./TestRunPanel";

const FIELD =
  "min-w-0 flex-1 rounded-md border border-field bg-surface px-2 py-1 font-mono text-xs text-foreground placeholder:text-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus pointer-coarse:min-h-11";

interface CodeProjectAnswerProps {
  /** The saved answer: {"path": "code", …}. */
  value: string;
  ariaLabel: string;
  onChange: (value: string) => void;
  /** The main language, for files whose extension doesn't say. */
  language: string;
  starterFiles: readonly StarterFile[];
  readOnly?: boolean;
  /** Running the project's tests, when the assignment allows it. */
  tests?: { questionId: string; actions: AnswerTestActions };
  /** The tutor's pointers into this project: each names its file. */
  feedback?: AnswerFeedback;
}

/**
 * Several files in one answer: a list of files beside an editor for the open one. Files the
 * assignment provides as read-only can be read but not edited, renamed or deleted.
 */
export function CodeProjectAnswer({
  value,
  ariaLabel,
  onChange,
  language,
  starterFiles,
  readOnly = false,
  tests,
  feedback,
}: CodeProjectAnswerProps) {
  const files = parseProject(value);
  const paths = Object.keys(files).sort();
  const locked = new Set(starterFiles.filter((file) => file.readOnly).map((file) => file.path));
  const [openPath, setOpenPath] = useState<string | null>(paths.find((path) => !locked.has(path)) ?? paths[0] ?? null);
  // A pointer in another file opens that file first. Handled once per request, while rendering.
  const reveal = feedback?.reveal ?? null;
  const [handledReveal, setHandledReveal] = useState<number | null>(null);
  if (reveal && reveal.request !== handledReveal) {
    setHandledReveal(reveal.request);
    const file = reveal.location.file;
    if (file && file in files) setOpenPath(file);
  }
  const current = openPath !== null && openPath in files ? openPath : (paths[0] ?? null);
  // The workspace passes this question's pointers; the editor shows the open file's.
  const pointers = feedback?.locations.filter((location) => (location.file ?? null) === current) ?? [];
  const revealHere = reveal && (reveal.location.file ?? null) === current ? reveal : null;
  const editable = !readOnly && current !== null && !locked.has(current);

  function change(next: Record<string, string>, open?: string | null) {
    onChange(serializeProject(next));
    if (open !== undefined) setOpenPath(open);
  }

  return (
    <fieldset aria-label={ariaLabel} className="flex h-full min-h-96 flex-col md:flex-row">
      <nav aria-label="Project files" className="flex shrink-0 flex-col gap-2 border-b border-line p-3 md:w-64 md:border-r md:border-b-0">
        <ul className="flex flex-col">
          {paths.map((path) => (
            <FileRow
              key={path}
              path={path}
              files={files}
              open={path === current}
              locked={locked.has(path) || readOnly}
              onOpen={() => setOpenPath(path)}
              onRename={(to) => {
                const { [path]: code, ...rest } = files;
                change({ ...rest, [to]: code }, to);
              }}
              onDelete={() => {
                const rest = Object.fromEntries(Object.entries(files).filter(([other]) => other !== path));
                change(rest, Object.keys(rest).sort()[0] ?? null);
              }}
            />
          ))}
        </ul>
        {!readOnly && <NewFile files={files} onAdd={(path) => change({ ...files, [path]: "" }, path)} />}
      </nav>
      <div className="flex min-h-80 min-w-0 flex-1 flex-col">
        {current === null ? (
          <p className="p-4 text-sm text-muted">Add a file to start, such as jsontree/JsonNode.java.</p>
        ) : (
          <>
            <p className="flex items-center gap-2 border-b border-line px-3 py-1.5 font-mono text-xs text-muted">
              {current}
              {locked.has(current) && <span className="font-sans">(provided, read-only)</span>}
            </p>
            <div className="min-h-0 flex-1">
              <CodeEditor
                key={current}
                value={files[current] ?? ""}
                language={languageForPath(current, language)}
                ariaLabel={`${current}, ${ariaLabel}`}
                onChange={(code) => change({ ...files, [current]: code })}
                readOnly={!editable}
                highlights={pointers.map(toHighlight)}
                onHighlightEdited={feedback?.onEdited}
                reveal={
                  revealHere
                    ? {
                        startLine: revealHere.location.start_line,
                        endLine: revealHere.location.end_line,
                        request: revealHere.request,
                      }
                    : null
                }
              />
            </div>
          </>
        )}
        {tests && <TestRunPanel questionId={tests.questionId} actions={tests.actions} />}
      </div>
    </fieldset>
  );
}

interface FileRowProps {
  path: string;
  files: Record<string, string>;
  open: boolean;
  locked: boolean;
  onOpen: () => void;
  onRename: (to: string) => void;
  onDelete: () => void;
}

/** One file: open it, and rename or delete it unless it's provided. */
function FileRow({ path, files, open, locked, onOpen, onRename, onDelete }: FileRowProps) {
  const inputId = useId();
  const [renaming, setRenaming] = useState(false);
  const [draft, setDraft] = useState(path);
  const problem = renaming ? pathProblem(files, draft, path) : null;

  function rename(event: FormEvent) {
    event.preventDefault();
    if (problem) return;
    setRenaming(false);
    if (draft.trim() !== path) onRename(draft.trim());
  }

  if (renaming) {
    return (
      <li className="flex flex-col gap-1 py-1">
        <form onSubmit={rename} className="flex gap-1">
          <label htmlFor={inputId} className="sr-only">
            New path for {path}
          </label>
          <input id={inputId} value={draft} maxLength={MAX_PROJECT_PATH_CHARS} onChange={(event) => setDraft(event.target.value)} className={FIELD} />
          <Button type="submit" variant="plain" size="small">
            Save
          </Button>
        </form>
        {problem && <ErrorMessage className="text-footnote">{problem}</ErrorMessage>}
      </li>
    );
  }

  const slash = path.lastIndexOf("/");
  const name = path.slice(slash + 1);
  const folder = slash >= 0 ? path.slice(0, slash + 1) : "";

  return (
    <li className="flex flex-col">
      <button
        type="button"
        onClick={onOpen}
        aria-current={open ? "true" : undefined}
        aria-label={`${path}${locked ? " (read-only)" : ""}`}
        title={path}
        className={`flex min-w-0 flex-col rounded px-2 py-1 text-left font-mono text-xs focus-visible:outline-2 focus-visible:outline-focus pointer-coarse:min-h-11 ${open ? "bg-accent-soft" : "hover:bg-fill"}`}
      >
        <span className={`truncate ${open ? "font-semibold" : ""}`}>{name}</span>
        {folder && <span className="truncate text-muted">{folder}</span>}
      </button>
      {/* Only the open file shows its actions, so names have room. */}
      {open && !locked && (
        <div className="flex gap-1 pl-1">
          <Button variant="plain" size="small" aria-label={`Rename ${path}`} onClick={() => setRenaming(true)}>
            Rename
          </Button>
          <Button variant="plain" size="small" aria-label={`Delete ${path}`} onClick={onDelete}>
            Delete
          </Button>
        </div>
      )}
    </li>
  );
}

/** A path field and Add file. */
function NewFile({ files, onAdd }: { files: Record<string, string>; onAdd: (path: string) => void }) {
  const inputId = useId();
  const [path, setPath] = useState("");
  const [problem, setProblem] = useState<string | null>(null);

  function add(event: FormEvent) {
    event.preventDefault();
    const issue = pathProblem(files, path);
    setProblem(issue);
    if (issue) return;
    onAdd(path.trim());
    setPath("");
  }

  return (
    <form onSubmit={add} className="flex flex-col gap-1">
      <div className="flex gap-1">
        <label htmlFor={inputId} className="sr-only">
          New file path
        </label>
        <input
          id={inputId}
          value={path}
          maxLength={MAX_PROJECT_PATH_CHARS}
          placeholder="test/JsonNodeTest.java"
          onChange={(event) => {
            setPath(event.target.value);
            setProblem(null);
          }}
          className={FIELD}
        />
        <Button type="submit" variant="tinted" size="small">
          Add file
        </Button>
      </div>
      {problem && (
        <ErrorMessage role="alert" className="text-footnote">
          {problem}
        </ErrorMessage>
      )}
    </form>
  );
}
