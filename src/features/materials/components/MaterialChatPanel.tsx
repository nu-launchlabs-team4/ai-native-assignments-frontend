"use client";

import { useRouter } from "next/navigation";
import { type DragEvent, type Ref, useEffect, useRef, useState } from "react";

import { Button } from "@/components/ui/Button";
import { ErrorMessage } from "@/components/ui/ErrorMessage";
import { ChatComposer } from "@/features/chat/components/ChatComposer";
import { ChatMessageList } from "@/features/chat/components/ChatMessageList";
import type { ChatMessage } from "@/features/chat/types";
import { ApiError } from "@/lib/api";
import type { MaterialChatMessageOut } from "@/lib/api-types";
import { ChatRole, ROUTES } from "@/lib/constants";

import type { StudentMaterialsClient } from "../materials-client";
import { type Passage, TOPIC_DRAG_TYPE, toPassage } from "../selection";
import { QuoteChip } from "./QuoteChip";

/** Ready-made questions about a passage, one click each. */
export const QUICK_PROMPTS = ["Explain this", "Give me an example", "Explain it more simply"] as const;

const EMPTY_HINT =
  "Select any passage in the lecture and choose Ask AI, or drag it here. You can also ask about anything the lecture covers.";
const UNEXPECTED_ERROR = "Something went wrong. Please try again.";

interface MaterialChatPanelProps {
  materialId: string;
  client: Pick<StudentMaterialsClient, "history" | "ask">;
  /** The passage the next question is about. */
  passage: Passage | null;
  onPassageChange: (passage: Passage | null) => void;
  /** A topic's name by id, for where a passage is from. */
  topicName: (topicId: string) => string | null;
  textareaRef?: Ref<HTMLTextAreaElement>;
  /** The button that asks about the text selected in the reader, for keyboard and screen-reader use. */
  askSelection?: { available: boolean; onAsk: () => void };
}

function toMessage(message: MaterialChatMessageOut): ChatMessage {
  return {
    id: message.id,
    role: message.role === ChatRole.STUDENT ? ChatRole.STUDENT : ChatRole.ASSISTANT,
    content: message.content,
    created_at: message.created_at,
    quote: message.quote,
  };
}

/**
 * The AI tutor beside the reader. It explains the lecture, and the passage the student picked
 * (with Ask AI, or by dragging it here) goes with the question. The conversation is the student's own.
 */
export function MaterialChatPanel({
  materialId,
  client,
  passage,
  onPassageChange,
  topicName,
  textareaRef,
  askSelection,
}: MaterialChatPanelProps) {
  const router = useRouter();
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [history, setHistory] = useState<"loading" | "ready" | "error">("loading");
  const [historyLoads, setHistoryLoads] = useState(0);
  const [draft, setDraft] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [dropping, setDropping] = useState(false);
  const pending = useRef(0);

  useEffect(() => {
    let cancelled = false;
    client
      .history(materialId)
      .then((loaded) => {
        if (cancelled) return;
        setMessages(loaded.messages.map(toMessage));
        setHistory("ready");
      })
      .catch(() => {
        if (!cancelled) setHistory("error");
      });
    return () => {
      cancelled = true;
    };
  }, [client, materialId, historyLoads]);

  async function send(text: string = draft) {
    const content = text.trim();
    if (!content || sending) return;
    const asked = passage;
    const mine: ChatMessage = {
      id: `pending-${++pending.current}`,
      role: ChatRole.STUDENT,
      content,
      created_at: new Date().toISOString(),
      quote: asked?.text ?? null,
    };
    setMessages((current) => [...current, mine]);
    setDraft("");
    onPassageChange(null);
    setError(null);
    setSending(true);
    try {
      const reply = await client.ask(materialId, { message: content, quote: asked?.text ?? null, topic_id: asked?.topicId ?? null });
      setMessages((current) => [
        ...current,
        { id: reply.message_id, role: ChatRole.ASSISTANT, content: reply.reply, created_at: new Date().toISOString() },
      ]);
    } catch (caught) {
      // Put the question and its passage back, so the student can send it again.
      setMessages((current) => current.filter((message) => message.id !== mine.id));
      setDraft(content);
      onPassageChange(asked);
      if (caught instanceof ApiError && caught.status === 401) {
        router.push(ROUTES.LOGIN);
        return;
      }
      setError(caught instanceof ApiError ? caught.message : UNEXPECTED_ERROR);
    } finally {
      setSending(false);
    }
  }

  function isText(event: DragEvent) {
    return Array.from(event.dataTransfer.types).includes("text/plain");
  }

  function onDrop(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();
    setDropping(false);
    const dropped = toPassage(event.dataTransfer.getData("text/plain"), event.dataTransfer.getData(TOPIC_DRAG_TYPE) || null);
    if (dropped) onPassageChange(dropped);
  }

  const source = passage?.topicId ? topicName(passage.topicId) : null;

  return (
    <div
      onDragOver={(event) => {
        if (!isText(event)) return;
        event.preventDefault();
        event.dataTransfer.dropEffect = "copy";
        setDropping(true);
      }}
      onDragLeave={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setDropping(false);
      }}
      onDrop={onDrop}
      className="relative flex min-h-[28rem] flex-col bg-surface lg:h-full lg:min-h-0"
    >
      <section aria-labelledby="material-ai" className="flex min-h-0 flex-1 flex-col">
        <div className="flex min-h-8 shrink-0 items-center justify-between gap-2 border-b border-line bg-surface-muted px-3 py-1">
          <h2 id="material-ai" className="text-xs font-semibold uppercase tracking-wider text-muted">
            AI tutor
          </h2>
          {askSelection && (
            <Button
              variant="plain"
              size="small"
              disabled={!askSelection.available}
              // Held back so a mouse click doesn't clear the selection it's about to send.
              onMouseDown={(event) => event.preventDefault()}
              onClick={askSelection.onAsk}
            >
              Ask about selection
            </Button>
          )}
        </div>
        <div className="flex min-h-0 flex-1 flex-col gap-3 p-4">
          {history === "loading" && (
            <p role="status" className="text-sm text-muted">
              Loading your conversation…
            </p>
          )}
          {history === "error" && (
            <div className="flex items-center gap-3 text-sm">
              <ErrorMessage role="alert" className="text-sm">
                Couldn&apos;t load your conversation.
              </ErrorMessage>
              <Button
                variant="plain"
                size="small"
                onClick={() => {
                  setHistory("loading");
                  setHistoryLoads((count) => count + 1);
                }}
              >
                Try again
              </Button>
            </div>
          )}
          <ChatMessageList messages={messages} isWaiting={sending} emptyHint={EMPTY_HINT} />
          {error && (
            <ErrorMessage role="alert" className="text-sm">
              {error}
            </ErrorMessage>
          )}
          {passage && (
            <div className="flex flex-col gap-2">
              <QuoteChip passage={passage} source={source} onRemove={() => onPassageChange(null)} />
              <div role="group" aria-label="Quick questions about the passage" className="flex flex-wrap gap-1.5">
                {QUICK_PROMPTS.map((prompt) => (
                  <Button key={prompt} variant="tinted" size="small" disabled={sending} onClick={() => void send(prompt)}>
                    {prompt}
                  </Button>
                ))}
              </div>
            </div>
          )}
          <ChatComposer
            draft={draft}
            onDraftChange={setDraft}
            onSend={() => void send()}
            isSending={sending}
            placeholder={passage ? "Ask about this passage…" : "Ask about the lecture…"}
            textareaRef={textareaRef}
          />
        </div>
      </section>
      {dropping && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-2 flex items-center justify-center rounded-xl border-2 border-dashed border-accent bg-surface/80 backdrop-blur-sm"
        >
          <span className="rounded-full bg-accent px-4 py-2 text-callout font-medium text-accent-foreground shadow-lg">
            Drop to ask about this
          </span>
        </div>
      )}
    </div>
  );
}
