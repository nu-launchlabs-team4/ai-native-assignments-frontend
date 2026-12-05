"use client";

import { useId } from "react";

import { Button } from "@/components/ui/Button";
import type { PracticeQuestion } from "@/lib/api-types";
import { MAX_PRACTICE_CHARS, MAX_PRACTICE_PER_TOPIC } from "@/lib/constants";

import { FIELD_CLASS } from "./fields";

interface PracticeEditorProps {
  /** The topic's name, so each field's label says which topic it belongs to. */
  topicName: string;
  practice: PracticeQuestion[];
  onChange: (practice: PracticeQuestion[]) => void;
}

/** A topic's practice questions and their answers: students check themselves with these. */
export function PracticeEditor({ topicName, practice, onChange }: PracticeEditorProps) {
  const baseId = useId();

  function update(index: number, change: Partial<PracticeQuestion>) {
    onChange(practice.map((entry, at) => (at === index ? { ...entry, ...change } : entry)));
  }

  return (
    <div className="flex flex-col gap-3">
      <h4 className="text-footnote font-semibold">Practice questions</h4>
      {practice.length === 0 && <p className="text-footnote text-muted">No practice questions for this topic.</p>}
      {practice.map((entry, index) => {
        const name = `${topicName}, practice question ${index + 1}`;
        return (
          <fieldset key={index} className="flex flex-col gap-2 rounded-lg border border-line p-3">
            <legend className="sr-only">{name}</legend>
            <label htmlFor={`${baseId}-q${index}`} className="text-caption font-semibold text-muted">
              Question {index + 1}
            </label>
            <textarea
              id={`${baseId}-q${index}`}
              rows={2}
              value={entry.question}
              maxLength={MAX_PRACTICE_CHARS}
              onChange={(event) => update(index, { question: event.target.value })}
              className={FIELD_CLASS}
            />
            <label htmlFor={`${baseId}-a${index}`} className="text-caption font-semibold text-muted">
              Answer
            </label>
            <textarea
              id={`${baseId}-a${index}`}
              rows={2}
              value={entry.answer}
              maxLength={MAX_PRACTICE_CHARS}
              onChange={(event) => update(index, { answer: event.target.value })}
              className={FIELD_CLASS}
            />
            <Button
              variant="plain"
              size="small"
              className="self-start"
              aria-label={`Remove ${name}`}
              onClick={() => onChange(practice.filter((_, at) => at !== index))}
            >
              Remove
            </Button>
          </fieldset>
        );
      })}
      {practice.length < MAX_PRACTICE_PER_TOPIC && (
        <Button
          variant="tinted"
          size="small"
          className="self-start"
          onClick={() => onChange([...practice, { question: "", answer: "" }])}
        >
          Add practice question
        </Button>
      )}
    </div>
  );
}
