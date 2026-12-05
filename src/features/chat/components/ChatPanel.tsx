"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";

import { Button } from "@/components/ui/Button";
import { ErrorMessage } from "@/components/ui/ErrorMessage";
import { Panel } from "@/components/ui/Panel";
import { ApiError } from "@/lib/api";
import { ChatRole, ROUTES } from "@/lib/constants";

import { sendChatMessage } from "../api";
import { mentionedQuestions } from "../question-mentions";
import type { ChatMessage, FeedbackLocation } from "../types";
import { AttemptFirstLock } from "./AttemptFirstLock";
import { ChatComposer } from "./ChatComposer";
import { ChatLocked } from "./ChatLocked";
import { ChatMessageList } from "./ChatMessageList";
import { QuestionHelpNote } from "./QuestionHelpNote";
import type { QuestionLinks } from "./TutorReply";

interface ChatPanelProps {
  /** The student's submission. Null until they start the assignment. */
  submissionId: string | null;
  /** The tutor gives feedback on the work once step 1 (the attempt) is saved. */
  attemptSaved: boolean;
  /** Before that, whether it explains the questions (it can't see the work then). */
  questionHelp?: boolean;
  /** The conversation so far, shown when the panel opens (after a reload or a pause). */
  loadHistory: () => Promise<ChatMessage[]>;
  /** Takes the student to Submit attempt, from the locked panel in step 1. */
  onGoToSubmit?: () => void;
  /** Links "Question N" in the tutor's replies to that question. */
  questionLinks?: QuestionLinks;
  /** Told what the latest tutor reply points to, so the list and the editor can mark it. */
  onFeedbackChange?: (feedback: LatestFeedback) => void;
  /**
   * When the attempt was handed in (ISO), during the steps that start from the tutor's feedback.
   * If the tutor hasn't written it since then, the panel asks for it straight away.
   */
  feedbackSince?: string | null;
  /** Asks the tutor for its first feedback on the attempt. */
  requestFirstFeedback?: () => Promise<ChatMessage>;
  /** Told whether the tutor's feedback on the attempt is on screen yet. */
  onFeedbackReady?: (ready: boolean) => void;
}

/** What the newest tutor reply points to: questions by number (1-based), and lines of code. */
export interface LatestFeedback {
  questions: number[];
  locations: FeedbackLocation[];
}

const NO_LOCATIONS: FeedbackLocation[] = [];

type HistoryStatus = "loading" | "ready" | "error";
type FirstFeedbackStatus = "idle" | "loading" | "error";

const UNEXPECTED_ERROR_MESSAGE = "Something went wrong. Please try again.";
const QUESTIONS_ONLY_HINT = "Ask what a question means, or what a word in it means.";

/** The AI tutor panel in the student workspace. */
export function ChatPanel({
  submissionId,
  attemptSaved,
  questionHelp = false,
  loadHistory,
  onGoToSubmit,
  questionLinks,
  onFeedbackChange,
  feedbackSince = null,
  requestFirstFeedback,
  onFeedbackReady,
}: ChatPanelProps) {
  const router = useRouter();
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [draft, setDraft] = useState("");
  const [isSending, setIsSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // The backend has the final say: it can lock chat even after the attempt
  // is saved, for example during the AI interview. A lock before the attempt (the professor
  // turned question help off) lifts once the attempt is in, so it remembers when it came.
  const [serverLock, setServerLock] = useState<{ reason: string; beforeAttempt: boolean } | null>(null);
  // A counter, not crypto.randomUUID(): that only exists on HTTPS or localhost,
  // so it would crash when testing over http://<laptop-IP>:3000.
  const pendingCount = useRef(0);

  const [historyStatus, setHistoryStatus] = useState<HistoryStatus>("loading");
  const [historyLoads, setHistoryLoads] = useState(0);
  const [firstFeedback, setFirstFeedback] = useState<FirstFeedbackStatus>("idle");
  const [firstFeedbackError, setFirstFeedbackError] = useState<string | null>(null);

  // Before the attempt the tutor only explains the questions; after it, it gives feedback.
  const questionsOnly = !attemptSaved && questionHelp;
  const unlocked = Boolean(submissionId) && (attemptSaved || questionHelp);
  const serverLockReason = serverLock && serverLock.beforeAttempt === !attemptSaved ? serverLock.reason : null;

  // Show the conversation so far. It replaces what's on screen, so showing the panel
  // again (Next keeps the page alive while the student is away) never doubles it.
  useEffect(() => {
    if (!unlocked) return;
    let cancelled = false;
    loadHistory()
      .then((history) => {
        if (cancelled) return;
        setMessages(history);
        setHistoryStatus("ready");
      })
      .catch(() => {
        if (!cancelled) setHistoryStatus("error");
      });
    return () => {
      cancelled = true;
    };
  }, [unlocked, loadHistory, historyLoads]);

  // The latest feedback is the newest tutor reply; the list marks the questions it names.
  const latest = messages.findLast((message) => message.role === ChatRole.ASSISTANT);
  const latestReply = latest?.content ?? "";
  const latestLocations = latest?.locations ?? NO_LOCATIONS;
  const questionCount = questionLinks?.count ?? 0;
  useEffect(() => {
    onFeedbackChange?.({ questions: mentionedQuestions(latestReply, questionCount), locations: latestLocations });
  }, [latestReply, latestLocations, questionCount, onFeedbackChange]);

  // The tutor's feedback on the attempt: any reply since it was handed in.
  const hasFeedback =
    feedbackSince === null ||
    messages.some(
      (message) => message.role === ChatRole.ASSISTANT && Date.parse(message.created_at) >= Date.parse(feedbackSince),
    );
  useEffect(() => {
    onFeedbackReady?.(hasFeedback);
  }, [hasFeedback, onFeedbackReady]);

  const askForFeedback = useCallback(async () => {
    if (!requestFirstFeedback) return;
    setFirstFeedback("loading");
    setFirstFeedbackError(null);
    try {
      const reply = await requestFirstFeedback();
      setMessages((current) => (current.some((message) => message.id === reply.id) ? current : [...current, reply]));
      setFirstFeedback("idle");
    } catch (caught) {
      setFirstFeedback("error");
      setFirstFeedbackError(caught instanceof ApiError ? caught.message : UNEXPECTED_ERROR_MESSAGE);
    }
  }, [requestFirstFeedback]);

  // Handing in the attempt starts the feedback: once the conversation has loaded and there's
  // no reply since, ask for it, so the student never has to guess what to type first.
  const asked = useRef(false);
  useEffect(() => {
    if (historyStatus !== "ready" || hasFeedback || asked.current || !requestFirstFeedback) return;
    asked.current = true;
    void askForFeedback();
  }, [historyStatus, hasFeedback, requestFirstFeedback, askForFeedback]);

  function retryHistory() {
    setHistoryStatus("loading");
    setHistoryLoads((count) => count + 1);
  }

  async function send(text: string = draft) {
    const content = text.trim();
    if (!submissionId || !content) {
      return;
    }
    const pending: ChatMessage = {
      id: `pending-${++pendingCount.current}`,
      role: ChatRole.STUDENT,
      content,
      created_at: new Date().toISOString(),
    };

    setMessages((current) => [...current, pending]);
    setDraft("");
    setError(null);
    setIsSending(true);
    try {
      const reply = await sendChatMessage(submissionId, content);
      setMessages((current) => [...current, reply]);
    } catch (caught) {
      // Take the unsent message back out and restore it so the student can retry.
      setMessages((current) => current.filter((message) => message.id !== pending.id));
      setDraft(content);
      handleSendError(caught);
    } finally {
      setIsSending(false);
    }
  }

  function handleSendError(caught: unknown) {
    if (!(caught instanceof ApiError)) {
      setError(UNEXPECTED_ERROR_MESSAGE);
      return;
    }
    if (caught.status === 401) {
      router.push(ROUTES.LOGIN);
      return;
    }
    if (caught.status === 403) {
      setServerLock({ reason: caught.message, beforeAttempt: !attemptSaved });
      return;
    }
    setError(caught.message);
  }

  return (
    <Panel title="AI tutor" headingId="workspace-ai" bodyClassName="flex flex-col gap-3 p-4">
      {!unlocked ? (
        <AttemptFirstLock onGoToSubmit={onGoToSubmit} />
      ) : serverLockReason ? (
        <ChatLocked reason={serverLockReason} />
      ) : (
        <>
          {historyStatus === "loading" && (
            <p role="status" className="text-sm text-muted">
              Loading your conversation…
            </p>
          )}
          {historyStatus === "error" && (
            <div className="flex items-center gap-3 text-sm">
              <ErrorMessage role="alert" className="text-sm">
                Couldn&apos;t load your conversation.
              </ErrorMessage>
              <Button variant="plain" size="small" onClick={retryHistory}>
                Try again
              </Button>
            </div>
          )}
          {questionsOnly && (
            <QuestionHelpNote
              onAsk={messages.length === 0 && !isSending ? (question) => void send(question) : undefined}
              onGoToSubmit={onGoToSubmit}
            />
          )}
          <ChatMessageList
            messages={messages}
            isWaiting={isSending || firstFeedback === "loading"}
            questionLinks={questionLinks}
            emptyHint={questionsOnly ? QUESTIONS_ONLY_HINT : undefined}
          />
          {firstFeedback === "loading" && (
            <p role="status" className="text-sm text-muted">
              Reading your attempt… The tutor&apos;s feedback can take up to a minute.
            </p>
          )}
          {firstFeedback === "error" && (
            <div role="alert" className="flex flex-col items-start gap-2 text-sm">
              <ErrorMessage className="text-sm">
                {firstFeedbackError ?? "The tutor couldn't give its feedback just now."}
              </ErrorMessage>
              <Button variant="tinted" size="small" onClick={() => void askForFeedback()}>
                Get feedback
              </Button>
            </div>
          )}
          {error && (
            <ErrorMessage role="alert" className="text-sm">
              {error}
            </ErrorMessage>
          )}
          <ChatComposer
            draft={draft}
            onDraftChange={setDraft}
            onSend={() => void send()}
            isSending={isSending}
            placeholder={questionsOnly ? "Ask what a question means…" : undefined}
          />
        </>
      )}
    </Panel>
  );
}
