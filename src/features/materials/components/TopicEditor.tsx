"use client";

import "katex/dist/katex.min.css";

import { useId, useState } from "react";

import { RichText } from "@/components/RichText";
import { Button } from "@/components/ui/Button";
import { SegmentedControl } from "@/components/ui/SegmentedControl";
import { MAX_MATERIAL_TITLE_CHARS, MAX_MATERIAL_TOPIC_CHARS } from "@/lib/constants";

import { type DraftTopic, pageRange } from "../materials";
import { FIELD_CLASS } from "./fields";
import { PracticeEditor } from "./PracticeEditor";

type View = "edit" | "preview";

const VIEWS = [
  { value: "edit", label: "Edit" },
  { value: "preview", label: "Preview" },
] as const;

interface TopicEditorProps {
  topic: DraftTopic;
  /** 1-based, as the topic list shows it. */
  number: number;
  total: number;
  onChange: (topic: DraftTopic) => void;
  onRemove: () => void;
  onMove: (offset: -1 | 1) => void;
}

/**
 * One topic on the review page: its title, its Markdown content (with a preview the way
 * students will read it), its pages in the PDF and its practice questions.
 */
export function TopicEditor({ topic, number, total, onChange, onRemove, onMove }: TopicEditorProps) {
  // A topic read from the PDF opens on the preview, so the professor reads it as students will.
  const [view, setView] = useState<View>(topic.content ? "preview" : "edit");
  const titleId = useId();
  const contentId = useId();
  const headingId = useId();
  const name = `Topic ${number}`;
  const pages = pageRange(topic);

  return (
    <section aria-labelledby={headingId} className="flex flex-col gap-4 rounded-xl border border-line bg-surface p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 id={headingId} className="text-headline">
          {name}
          {pages && <span className="ml-2 text-footnote font-normal text-muted">{pages}</span>}
        </h3>
        <div className="flex flex-wrap gap-1">
          <Button variant="plain" size="small" disabled={number === 1} aria-label={`Move ${name} up`} onClick={() => onMove(-1)}>
            Move up
          </Button>
          <Button variant="plain" size="small" disabled={number === total} aria-label={`Move ${name} down`} onClick={() => onMove(1)}>
            Move down
          </Button>
          <Button variant="plain" size="small" disabled={total === 1} aria-label={`Remove ${name}`} onClick={onRemove}>
            Remove topic
          </Button>
        </div>
      </div>

      <div className="flex flex-col gap-2">
        <label htmlFor={titleId} className="text-footnote font-semibold">
          {name} title
        </label>
        <input
          id={titleId}
          value={topic.title}
          maxLength={MAX_MATERIAL_TITLE_CHARS}
          onChange={(event) => onChange({ ...topic, title: event.target.value })}
          className={FIELD_CLASS}
        />
      </div>

      <div className="flex flex-col gap-2">
        <div className="flex flex-wrap items-end justify-between gap-2">
          {view === "edit" ? (
            <label htmlFor={contentId} className="text-footnote font-semibold">
              {name} content (Markdown)
            </label>
          ) : (
            <p className="text-footnote font-semibold">{name} content, as students will read it</p>
          )}
          <SegmentedControl
            legend={`Show ${name} content as`}
            hideLegend
            segments={VIEWS}
            value={view}
            onChange={setView}
            className="w-44"
          />
        </div>
        {view === "edit" ? (
          <>
            <textarea
              id={contentId}
              rows={14}
              value={topic.content}
              maxLength={MAX_MATERIAL_TOPIC_CHARS}
              onChange={(event) => onChange({ ...topic, content: event.target.value })}
              className={`${FIELD_CLASS} font-mono text-footnote leading-6`}
            />
            <p className="text-caption text-muted">
              Markdown: ### for a subheading, - for a list, $x^2$ for math, ``` for code.
            </p>
          </>
        ) : (
          <div className="rounded-lg border border-line bg-background px-4 py-3 text-body">
            {topic.content.trim() ? (
              <RichText text={topic.content} math />
            ) : (
              <p className="text-muted">Nothing here yet. Choose Edit to write this topic.</p>
            )}
          </div>
        )}
      </div>

      <PracticeEditor topicName={name} practice={topic.practice} onChange={(practice) => onChange({ ...topic, practice })} />
    </section>
  );
}
