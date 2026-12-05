// KaTeX's stylesheet for the math in tutor replies; its fonts are bundled, not fetched elsewhere.
import "katex/dist/katex.min.css";

import { useEffect, useRef } from "react";

import { ChatRole } from "@/lib/constants";

import type { ChatMessage } from "../types";
import { type QuestionLinks, TutorReply } from "./TutorReply";

interface ChatMessageListProps {
  messages: ChatMessage[];
  isWaiting: boolean;
  /** Links "Question N" in the tutor's replies to the question. */
  questionLinks?: QuestionLinks;
  /** What the empty conversation suggests asking. */
  emptyHint?: string;
}

const ROLE_LABEL: Record<ChatRole, string> = {
  [ChatRole.STUDENT]: "You",
  [ChatRole.ASSISTANT]: "Tutor",
};

const BUBBLE_STYLE: Record<ChatRole, string> = {
  [ChatRole.STUDENT]: "self-end bg-accent text-accent-foreground",
  [ChatRole.ASSISTANT]: "self-start bg-surface-muted text-foreground",
};

/** The scrolling conversation between the student and the tutor. */
export function ChatMessageList({ messages, isWaiting, questionLinks, emptyHint }: ChatMessageListProps) {
  const logRef = useRef<HTMLDivElement>(null);

  // Scroll the conversation's own box to its newest message. scrollIntoView would scroll every
  // box around it too, so on a phone, where the panes stack, the page jumped down to the chat.
  useEffect(() => {
    const log = logRef.current;
    if (log) log.scrollTop = log.scrollHeight;
  }, [messages, isWaiting]);

  return (
    <div
      ref={logRef}
      role="log"
      aria-live="polite"
      aria-label="Conversation with the AI tutor"
      className="relative flex min-h-48 flex-1 flex-col gap-3 overflow-y-auto"
    >
      {messages.length === 0 && !isWaiting && (
        <p className="m-auto text-center text-sm text-muted">
          {emptyHint ?? "Ask a question about your work. The tutor will guide you without giving away the answer."}
        </p>
      )}
      {messages.map((message) => (
        <div
          key={message.id}
          className={`max-w-[85%] min-w-0 rounded-lg px-3 py-2 text-sm ${BUBBLE_STYLE[message.role]}`}
        >
          <p className="sr-only">{ROLE_LABEL[message.role]} said:</p>
          {/* The tutor writes Markdown and LaTeX; the student's own words stay exactly as typed. */}
          {message.role === ChatRole.ASSISTANT ? (
            <TutorReply content={message.content} locations={message.locations} questionLinks={questionLinks} />
          ) : (
            <>
              {message.quote && (
                <blockquote className="mb-1.5 line-clamp-4 border-l-2 border-current pl-2 text-xs whitespace-pre-wrap break-words opacity-85">
                  <span className="sr-only">About this passage: </span>
                  {message.quote}
                </blockquote>
              )}
              <p className="whitespace-pre-wrap break-words">{message.content}</p>
            </>
          )}
        </div>
      ))}
      {isWaiting && (
        <p className="self-start text-sm text-muted">Tutor is thinking…</p>
      )}
    </div>
  );
}
