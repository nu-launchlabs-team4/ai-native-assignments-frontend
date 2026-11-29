"use client";

import { useId, useState } from "react";

import { ErrorMessage } from "@/components/ui/ErrorMessage";
import { MAX_URL_CHARS } from "@/lib/constants";

import { isValidUrl, parseLinks, serializeLinks } from "../links";

const NOT_A_URL = "Use a full https:// address, such as https://my-app.vercel.app. Not saved until then.";

interface LinkAnswerProps {
  /** What each link is, in order, such as "Deployed app" and "Source repository". */
  labels: readonly string[];
  /** The saved answer: a JSON object of label to URL. */
  value: string;
  /** Names the group of fields for screen readers, such as "Your answer to question 1". */
  ariaLabel: string;
  onChange: (value: string) => void;
  readOnly?: boolean;
}

/**
 * One field per link the question asks for. A link is only saved once it's a full https
 * address (or cleared), so autosave never sends one the backend would refuse.
 */
export function LinkAnswer({ labels, value, ariaLabel, onChange, readOnly = false }: LinkAnswerProps) {
  const idPrefix = useId();
  const saved = parseLinks(value);
  // What the student is typing, which may not be a full address yet.
  const [drafts, setDrafts] = useState<Record<string, string>>(saved);

  function change(label: string, typed: string) {
    setDrafts((current) => ({ ...current, [label]: typed }));
    const trimmed = typed.trim();
    if (trimmed === "" || isValidUrl(trimmed)) {
      onChange(serializeLinks(labels, { ...saved, [label]: trimmed }));
    }
  }

  return (
    <fieldset aria-label={ariaLabel} className="flex flex-col gap-5 p-4">
      {labels.map((label, index) => {
        const inputId = `${idPrefix}-${index}`;
        const errorId = `${inputId}-error`;
        const typed = (drafts[label] ?? "").trim();
        const invalid = typed !== "" && !isValidUrl(typed);
        const savedUrl = saved[label] ?? "";

        return (
          <div key={label} className="flex flex-col gap-1.5">
            <label htmlFor={inputId} className="text-sm font-medium">
              {label}
            </label>
            {readOnly ? (
              <p id={inputId} className="text-sm">
                {savedUrl ? <ExternalLink url={savedUrl} /> : <span className="text-muted">Not given</span>}
              </p>
            ) : (
              <>
                <div className="flex gap-2">
                  <input
                    id={inputId}
                    type="url"
                    inputMode="url"
                    autoComplete="url"
                    spellCheck={false}
                    maxLength={MAX_URL_CHARS}
                    placeholder="https://"
                    value={drafts[label] ?? ""}
                    onChange={(event) => change(label, event.target.value)}
                    aria-invalid={invalid || undefined}
                    aria-describedby={invalid ? errorId : undefined}
                    className={`min-w-0 flex-1 rounded-md border bg-surface px-3 py-2 font-mono text-sm text-foreground placeholder:text-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus pointer-coarse:min-h-11 ${invalid ? "border-danger" : "border-field"}`}
                  />
                  {savedUrl && !invalid && <ExternalLink url={savedUrl} label="Open" />}
                </div>
                {invalid && (
                  <ErrorMessage id={errorId} className="text-footnote">
                    {NOT_A_URL}
                  </ErrorMessage>
                )}
              </>
            )}
          </div>
        );
      })}
    </fieldset>
  );
}

/** Opens a student's link in a new tab, without giving that page access to this one. */
function ExternalLink({ url, label }: { url: string; label?: string }) {
  return (
    <a
      href={url}
      target="_blank"
      rel="noopener noreferrer"
      className="self-center break-all text-foreground underline underline-offset-4 hover:text-brand-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
    >
      {label ?? url}{" "}
      <span className="sr-only">(opens in a new tab)</span>
    </a>
  );
}
