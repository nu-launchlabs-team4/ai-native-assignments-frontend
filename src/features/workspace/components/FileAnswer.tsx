"use client";

import { type ChangeEvent, type DragEvent, useEffect, useId, useRef, useState } from "react";

import { Button } from "@/components/ui/Button";
import { ErrorMessage } from "@/components/ui/ErrorMessage";
import { ApiError } from "@/lib/api";
import { ANSWER_FILE_ACCEPT, MAX_FILE_CAPTION_CHARS, MAX_FILES_PER_ANSWER, MAX_PDF_MB } from "@/lib/constants";

import { type AnswerFile, isImage, parseFiles, serializeFiles } from "../files";
import type { AnswerFileActions } from "../types";

const UPLOAD_FAILED = "Couldn't attach the file. Try again.";
const OPEN_FAILED = "Couldn't open the file. Try again.";

interface FileAnswerProps {
  questionId: string;
  /** The saved answer: a JSON list of files. */
  value: string;
  ariaLabel: string;
  onChange: (value: string) => void;
  actions: AnswerFileActions;
  readOnly?: boolean;
}

/**
 * Files the student attaches to a question (PDF, PNG, JPEG), each with a caption that
 * says what it shows. Files are stored first, then listed in the answer.
 */
export function FileAnswer({ questionId, value, ariaLabel, onChange, actions, readOnly = false }: FileAnswerProps) {
  const inputId = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const files = parseFiles(value);
  const [uploading, setUploading] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const canAttach = !readOnly && files.length < MAX_FILES_PER_ANSWER;

  async function attach(chosen: File | undefined) {
    if (!chosen) return;
    setError(null);
    setUploading(true);
    try {
      const stored = await actions.upload(questionId, chosen);
      onChange(serializeFiles([...files, { path: stored.path, name: stored.name, caption: "" }]));
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : UPLOAD_FAILED);
    } finally {
      setUploading(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  }

  function update(index: number, change: Partial<AnswerFile> | null) {
    const next = change === null ? files.filter((_, at) => at !== index) : files.map((file, at) => (at === index ? { ...file, ...change } : file));
    onChange(serializeFiles(next));
  }

  function drop(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();
    setDragging(false);
    if (canAttach) void attach(event.dataTransfer.files[0]);
  }

  return (
    <fieldset aria-label={ariaLabel} className="flex flex-col gap-4 p-4">
      {files.length === 0 && readOnly && <p className="text-sm text-muted">No files attached.</p>}
      {files.length > 0 && (
        <ul aria-label="Attached files" className="flex flex-col gap-3">
          {files.map((file, index) => (
            <AttachedFile
              key={file.path}
              file={file}
              readOnly={readOnly}
              actions={actions}
              onCaption={(caption) => update(index, { caption })}
              onRemove={() => update(index, null)}
            />
          ))}
        </ul>
      )}

      {canAttach && (
        <div
          onDragOver={(event) => {
            event.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={drop}
          className={`flex flex-col items-center gap-2 rounded-lg border border-dashed px-4 py-6 text-center text-sm ${dragging ? "border-foreground bg-accent-soft" : "border-field"}`}
        >
          <p className="text-muted">Drag a PDF, PNG or JPEG here, up to {MAX_PDF_MB} MB.</p>
          <input
            ref={inputRef}
            id={inputId}
            type="file"
            accept={ANSWER_FILE_ACCEPT}
            className="sr-only"
            disabled={uploading}
            onChange={(event: ChangeEvent<HTMLInputElement>) => void attach(event.target.files?.[0])}
          />
          <Button variant="tinted" size="small" disabled={uploading} onClick={() => inputRef.current?.click()}>
            {uploading ? "Attaching…" : files.length === 0 ? "Attach a file" : "Attach another file"}
          </Button>
          <p role="status" className="sr-only">
            {uploading ? "Attaching the file…" : ""}
          </p>
        </div>
      )}
      {!readOnly && files.length >= MAX_FILES_PER_ANSWER && (
        <p className="text-sm text-muted">That&apos;s the most files one question takes. Remove one to attach another.</p>
      )}
      {error && (
        <ErrorMessage role="alert" className="text-sm">
          {error}
        </ErrorMessage>
      )}
    </fieldset>
  );
}

interface AttachedFileProps {
  file: AnswerFile;
  readOnly: boolean;
  actions: AnswerFileActions;
  onCaption: (caption: string) => void;
  onRemove: () => void;
}

/** One attached file: a preview for images, its name, its caption, and open or remove. */
function AttachedFile({ file, readOnly, actions, onCaption, onRemove }: AttachedFileProps) {
  const captionId = useId();
  const [preview, setPreview] = useState<string | null>(null);
  const [openError, setOpenError] = useState(false);

  // Images get a small preview through a short-lived link.
  useEffect(() => {
    if (!isImage(file)) return;
    let cancelled = false;
    actions
      .link(file.path)
      .then((url) => {
        if (!cancelled) setPreview(url);
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, [actions, file]);

  async function open() {
    setOpenError(false);
    try {
      window.open(await actions.link(file.path), "_blank", "noopener,noreferrer");
    } catch {
      setOpenError(true);
    }
  }

  return (
    <li className="flex gap-3 rounded-lg border border-line p-3">
      {isImage(file) && (
        <div className="size-20 shrink-0 overflow-hidden rounded-md bg-fill">
          {/* eslint-disable-next-line @next/next/no-img-element -- a short-lived signed link, not a static asset */}
          {preview && <img src={preview} alt={file.caption || `Preview of ${file.name}`} className="size-full object-cover" />}
        </div>
      )}
      <div className="flex min-w-0 flex-1 flex-col gap-2">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <span className="min-w-0 truncate text-sm font-medium">{file.name}</span>
          <Button variant="plain" size="small" onClick={open} aria-label={`Open ${file.name}`}>
            Open
          </Button>
          {!readOnly && (
            <Button variant="plain" size="small" onClick={onRemove} aria-label={`Remove ${file.name}`}>
              Remove
            </Button>
          )}
        </div>
        {readOnly ? (
          file.caption && <p className="text-sm text-muted">{file.caption}</p>
        ) : (
          <>
            <label htmlFor={captionId} className="text-footnote font-medium text-muted">
              What does it show?
            </label>
            <input
              id={captionId}
              value={file.caption}
              maxLength={MAX_FILE_CAPTION_CHARS}
              placeholder="Schedule 1's precedence graph: T1 → T2, no cycle"
              onChange={(event) => onCaption(event.target.value)}
              className="rounded-md border border-field bg-surface px-3 py-1.5 text-sm text-foreground placeholder:text-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus pointer-coarse:min-h-11"
            />
          </>
        )}
        {openError && (
          <ErrorMessage role="alert" className="text-footnote">
            {OPEN_FAILED}
          </ErrorMessage>
        )}
      </div>
    </li>
  );
}
