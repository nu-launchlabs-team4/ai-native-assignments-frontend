"use client";

import "katex/dist/katex.min.css";

import { useId, useState } from "react";

import { RichText } from "@/components/RichText";
import { ChatRole } from "@/lib/constants";

import type { ChatTrailEntry } from "../trail";
import { LocalTime } from "./LocalTime";

/** Replies longer than this start folded, so one long answer doesn't bury the rest of the trail. */
export const LONG_REPLY_CHARS = 600;

interface TrailConversationProps {
  messages: readonly ChatTrailEntry[];
  /** Asked before the attempt was handed in, when the tutor could only explain the questions. */
  beforeAttempt: boolean;
}

/** A run of chat between the student and the AI tutor, laid out like the chat the student saw. */
export function TrailConversation({ messages, beforeAttempt }: TrailConversationProps) {
  return (
    <section
      aria-label={beforeAttempt ? "Questions before the attempt" : "Conversation with the AI tutor"}
      className="flex flex-col gap-4 rounded-xl border border-line bg-surface p-4 sm:p-5"
    >
      <p className="text-footnote text-muted">
        {beforeAttempt ? (
          <>
            <span className="font-semibold text-foreground">Before the attempt.</span> The tutor could only explain what
            the questions ask, not check answers.
          </>
        ) : (
          <span className="font-semibold text-foreground">Conversation with the AI tutor</span>
        )}
      </p>
      <ol className="flex flex-col gap-4">
        {messages.map((message, index) =>
          message.role === ChatRole.STUDENT ? (
            <li key={message.id} className="flex flex-col items-end gap-1">
              <Speaker name="Student" iso={message.created_at} />
              <p className="max-w-prose whitespace-pre-wrap break-words rounded-2xl rounded-br-md bg-accent-soft px-4 py-2.5 text-body">
                {message.content}
              </p>
            </li>
          ) : (
            <li key={message.id} className="flex flex-col items-start gap-1">
              {/* A conversation that opens with the tutor began with its automatic feedback. */}
              <Speaker
                name={!beforeAttempt && index === 0 ? "AI tutor, feedback on the attempt" : "AI tutor"}
                iso={message.created_at}
              />
              <TutorBubble content={message.content} />
            </li>
          ),
        )}
      </ol>
    </section>
  );
}

function Speaker({ name, iso }: { name: string; iso: string }) {
  return (
    <p className="text-caption text-muted">
      <span className="font-semibold text-foreground">{name}</span> · <LocalTime iso={iso} show="time" />
    </p>
  );
}

/** The tutor's reply, formatted as the student saw it. A long one starts folded, with a button to open it. */
function TutorBubble({ content }: { content: string }) {
  const long = content.length > LONG_REPLY_CHARS;
  const [open, setOpen] = useState(!long);
  const bodyId = useId();

  return (
    <div className="flex w-full max-w-prose flex-col items-start gap-2">
      <div
        id={bodyId}
        className={`relative w-full overflow-hidden break-words rounded-2xl rounded-bl-md border border-line bg-surface-muted px-4 py-3 text-body ${open ? "" : "max-h-48"}`}
      >
        <RichText text={content} math />
        {!open && (
          // Fades the cut-off text, so it reads as "more below" rather than broken.
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-surface-muted to-transparent"
          />
        )}
      </div>
      {long && (
        <button
          type="button"
          aria-expanded={open}
          aria-controls={bodyId}
          onClick={() => setOpen((current) => !current)}
          className="rounded-md text-footnote font-medium text-foreground underline underline-offset-4 hover:text-brand-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus pointer-coarse:min-h-11"
        >
          {open ? "Show less" : "Show full reply"}
        </button>
      )}
    </div>
  );
}
