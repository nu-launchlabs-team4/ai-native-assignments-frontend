import { Button } from "@/components/ui/Button";
import { ErrorMessage } from "@/components/ui/ErrorMessage";
import { MAX_PROJECT_FILES, MAX_PROJECT_PATH_CHARS } from "@/lib/constants";

import type { SetupQuestion } from "../types";

type StarterFile = NonNullable<SetupQuestion["starter_files"]>[number];

const FIELD =
  "rounded-lg border border-field bg-surface px-3 py-1.5 text-callout text-foreground placeholder:text-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus pointer-coarse:min-h-11";

interface StarterFilesEditorProps {
  idPrefix: string;
  files: readonly StarterFile[];
  /** Why the files can't be saved yet, or null. */
  problem: string | null;
  onChange: (files: StarterFile[]) => void;
}

/** The files a code project starts with, such as interfaces the assignment provides. */
export function StarterFilesEditor({ idPrefix, files, problem, onChange }: StarterFilesEditorProps) {
  function update(index: number, change: Partial<StarterFile>) {
    onChange(files.map((file, at) => (at === index ? { ...file, ...change } : file)));
  }

  return (
    <fieldset className="flex w-full flex-col gap-3" aria-describedby={problem ? `${idPrefix}-starters-error` : undefined}>
      <legend className="mb-1 text-footnote font-semibold">Starter files</legend>
      {files.length === 0 && <p className="text-callout text-muted">Students start with an empty project. Add the files you provide.</p>}
      {files.map((file, index) => {
        const id = `${idPrefix}-starter-${index}`;
        const name = file.path.trim() || `file ${index + 1}`;
        return (
          <div key={index} className="flex flex-col gap-2 rounded-lg border border-line p-3">
            <label htmlFor={`${id}-path`} className="text-footnote text-muted">
              Path
            </label>
            <input
              id={`${id}-path`}
              value={file.path}
              maxLength={MAX_PROJECT_PATH_CHARS}
              placeholder="jsontree/JsonNode.java"
              onChange={(event) => update(index, { path: event.target.value })}
              className={`${FIELD} font-mono`}
            />
            <label htmlFor={`${id}-content`} className="text-footnote text-muted">
              Contents
            </label>
            <textarea
              id={`${id}-content`}
              value={file.content ?? ""}
              rows={5}
              spellCheck={false}
              onChange={(event) => update(index, { content: event.target.value })}
              className={`${FIELD} font-mono text-footnote`}
            />
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label className="flex items-center gap-2 text-callout">
                <input
                  type="checkbox"
                  checked={file.read_only ?? false}
                  onChange={(event) => update(index, { read_only: event.target.checked })}
                  className="size-4 accent-current"
                />
                Read-only: students can&apos;t change it
              </label>
              <Button variant="plain" size="small" onClick={() => onChange(files.filter((_, at) => at !== index))} aria-label={`Remove ${name}`}>
                Remove
              </Button>
            </div>
          </div>
        );
      })}
      {files.length < MAX_PROJECT_FILES && (
        <Button variant="plain" size="small" className="self-start" onClick={() => onChange([...files, { path: "", content: "", read_only: false }])}>
          Add a starter file
        </Button>
      )}
      {problem && (
        <ErrorMessage id={`${idPrefix}-starters-error`} className="text-callout font-medium">
          {problem}
        </ErrorMessage>
      )}
    </fieldset>
  );
}
