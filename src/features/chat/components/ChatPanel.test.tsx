import { act, fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { ApiError } from "@/lib/api";
import { ChatRole, ROUTES } from "@/lib/constants";

import { sendChatMessage } from "../api";
import type { ChatMessage } from "../types";
import { ChatPanel } from "./ChatPanel";

const push = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ push }) }));
vi.mock("../api", () => ({ sendChatMessage: vi.fn() }));

const sendMock = vi.mocked(sendChatMessage);

const REPLY = {
  id: "reply-1",
  role: ChatRole.ASSISTANT,
  content: "What does your loop do on the last index?",
  created_at: "2026-11-20T00:00:00Z",
};

beforeEach(() => {
  sendMock.mockReset();
  push.mockReset();
});

const noHistory = () => Promise.resolve([]);

async function renderUnlocked(loadHistory: () => Promise<ChatMessage[]> = noHistory) {
  render(<ChatPanel submissionId="sub-1" attemptSaved loadHistory={loadHistory} />);
  // Let the conversation load.
  await act(async () => {});
}

function typeAndSend(text: string) {
  fireEvent.change(screen.getByLabelText("Message the AI tutor"), { target: { value: text } });
  fireEvent.click(screen.getByRole("button", { name: "Send" }));
}

describe("ChatPanel", () => {
  it("is locked until the attempt is saved, and says why, what opens it and what it will do", () => {
    const onGoToSubmit = vi.fn();
    render(<ChatPanel submissionId="sub-1" attemptSaved={false} loadHistory={noHistory} onGoToSubmit={onGoToSubmit} />);

    expect(screen.getByRole("heading", { name: "The tutor opens after your attempt" })).toBeDefined();
    expect(screen.getByText(/so your thinking is on record/)).toBeDefined();
    expect(screen.getByText("Never writes the full solution for you")).toBeDefined();
    expect(screen.queryByLabelText("Message the AI tutor")).toBeNull();

    fireEvent.click(screen.getByRole("button", { name: "Go to Submit attempt" }));
    expect(onGoToSubmit).toHaveBeenCalledOnce();
  });

  it("is locked when there is no submission yet, without a button when there's nowhere to go", () => {
    render(<ChatPanel submissionId={null} attemptSaved loadHistory={noHistory} />);

    expect(screen.getByRole("heading", { name: "The tutor opens after your attempt" })).toBeDefined();
    expect(screen.queryByRole("button", { name: "Go to Submit attempt" })).toBeNull();
  });

  it("sends the message and shows the tutor's reply", async () => {
    sendMock.mockResolvedValue(REPLY);
    await renderUnlocked();

    typeAndSend("Why is my output off by one?");

    expect(await screen.findByText(REPLY.content)).toBeDefined();
    expect(screen.getByText("Why is my output off by one?")).toBeDefined();
    expect(sendMock).toHaveBeenCalledWith("sub-1", "Why is my output off by one?");
  });

  it("formats the tutor's reply but keeps the student's message as typed", async () => {
    sendMock.mockResolvedValue({ ...REPLY, content: "Check **the last index**:\n\n- try `[]`\n- then $n = 1$" });
    await renderUnlocked();

    typeAndSend("Is **this** right?");

    expect((await screen.findByText("the last index")).tagName).toBe("STRONG");
    expect(screen.getByText("[]").tagName).toBe("CODE");
    expect(document.querySelector(".katex")).not.toBeNull();
    expect(screen.getByText("Is **this** right?")).toBeDefined();
  });

  it("links the questions the tutor names, and reports them for the list", async () => {
    const onOpen = vi.fn();
    const onFeedbackChange = vi.fn();
    const history: ChatMessage[] = [
      {
        ...REPLY,
        content: "In Question 2, check the last index. `Q3` is a variable, and Question 9 doesn't exist. [Docs](https://docs.python.org)",
      },
    ];
    render(
      <ChatPanel
        submissionId="sub-1"
        attemptSaved
        loadHistory={() => Promise.resolve(history)}
        questionLinks={{ count: 3, onOpen }}
        onFeedbackChange={onFeedbackChange}
      />,
    );
    await act(async () => {});

    fireEvent.click(screen.getByRole("button", { name: "Open question 2" }));
    expect(onOpen).toHaveBeenCalledWith(2);
    expect(screen.queryByRole("button", { name: /Open question (3|9)/ })).toBeNull();
    expect(screen.getByRole("link", { name: "Docs (opens in a new tab)" })).toBeDefined();
    expect(onFeedbackChange).toHaveBeenLastCalledWith({ questions: [2], locations: [] });
  });

  it("lists where the reply points in the code, and opens a location", async () => {
    const onOpenLocation = vi.fn();
    const onFeedbackChange = vi.fn();
    const location = { question_id: "q1", start_line: 3, end_line: 4, note: "Check the empty string here" };
    const history: ChatMessage[] = [{ ...REPLY, content: "Look at Question 1.", locations: [location] }];
    render(
      <ChatPanel
        submissionId="sub-1"
        attemptSaved
        loadHistory={() => Promise.resolve(history)}
        questionLinks={{ count: 3, onOpen: vi.fn(), numberOf: (id) => (id === "q1" ? 1 : null), onOpenLocation }}
        onFeedbackChange={onFeedbackChange}
      />,
    );
    await act(async () => {});

    fireEvent.click(screen.getByRole("button", { name: "Show Question 1, lines 3–4 in the editor" }));
    expect(onOpenLocation).toHaveBeenCalledWith(location);
    expect(onFeedbackChange).toHaveBeenLastCalledWith({ questions: [1], locations: [location] });
  });

  it("shows the rate-limit message on 429 and keeps the draft", async () => {
    sendMock.mockRejectedValue(
      new ApiError("Too many requests. Please wait a moment and try again.", 429, "rate_limited", null),
    );
    await renderUnlocked();

    typeAndSend("Help again");

    expect((await screen.findByRole("alert")).textContent).toContain("Too many requests");
    expect((screen.getByLabelText("Message the AI tutor") as HTMLTextAreaElement).value).toBe("Help again");
  });

  it("locks with the backend's message on 403", async () => {
    sendMock.mockRejectedValue(
      new ApiError("Chat is closed during the AI interview.", 403, "forbidden", null),
    );
    await renderUnlocked();

    typeAndSend("Can you help?");

    expect(await screen.findByText("Chat is closed during the AI interview.")).toBeDefined();
    expect(screen.getByText("AI tutor is locked")).toBeDefined();
  });

  it("sends without crypto.randomUUID, which plain-http origins lack", async () => {
    vi.stubGlobal("crypto", {});
    sendMock.mockResolvedValue(REPLY);
    await renderUnlocked();

    typeAndSend("First question");
    expect(await screen.findByText(REPLY.content)).toBeDefined();

    vi.unstubAllGlobals();
  });

  it("sends the student to login on 401", async () => {
    sendMock.mockRejectedValue(new ApiError("Your session has expired.", 401, "unauthorized", null));
    await renderUnlocked();

    typeAndSend("Hello");

    await vi.waitFor(() => expect(push).toHaveBeenCalledWith(ROUTES.LOGIN));
  });

  it("shows the conversation so far when it opens", async () => {
    const question = { ...REPLY, id: "m-1", role: ChatRole.STUDENT, content: "Is my loop right?" };
    await renderUnlocked(() => Promise.resolve([question, REPLY]));

    expect(screen.getByText("Is my loop right?")).toBeDefined();
    expect(screen.getByText(REPLY.content)).toBeDefined();
    expect(screen.queryByText("Loading your conversation…")).toBeNull();
  });

  it("offers to try again when the conversation can't load", async () => {
    const loadHistory = vi.fn().mockRejectedValueOnce(new Error("offline")).mockResolvedValueOnce([REPLY]);
    await renderUnlocked(loadHistory);

    expect(screen.getByRole("alert").textContent).toBe("Couldn't load your conversation.");

    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Try again" }));
    });

    expect(loadHistory).toHaveBeenCalledTimes(2);
    expect(screen.getByText(REPLY.content)).toBeDefined();
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("doesn't load the conversation while the tutor is locked", () => {
    const loadHistory = vi.fn().mockResolvedValue([]);
    render(<ChatPanel submissionId="sub-1" attemptSaved={false} loadHistory={loadHistory} />);

    expect(loadHistory).not.toHaveBeenCalled();
  });

  describe("before the attempt, with question help", () => {
    async function renderQuestionsOnly(onGoToSubmit = vi.fn()) {
      const view = render(
        <ChatPanel submissionId="sub-1" attemptSaved={false} questionHelp loadHistory={noHistory} onGoToSubmit={onGoToSubmit} />,
      );
      await act(async () => {});
      return view;
    }

    it("explains what the tutor does now, and offers starter questions that send", async () => {
      const onGoToSubmit = vi.fn();
      sendMock.mockResolvedValueOnce({ ...REPLY, content: "Question 1 asks you to count vowels." });
      await renderQuestionsOnly(onGoToSubmit);

      expect(screen.getByRole("heading", { name: "Questions only, until your attempt" })).toBeDefined();
      expect(screen.getByText(/can't see your work yet/)).toBeDefined();
      expect(screen.getByPlaceholderText("Ask what a question means…")).toBeDefined();

      fireEvent.click(screen.getByRole("button", { name: "Go to Submit attempt" }));
      expect(onGoToSubmit).toHaveBeenCalledOnce();

      await act(async () => {
        fireEvent.click(screen.getByRole("button", { name: "Summarize Question 1" }));
      });
      expect(sendMock).toHaveBeenCalledWith("sub-1", "Summarize Question 1");
      expect(screen.getByText("Question 1 asks you to count vowels.")).toBeDefined();
      // The starters are for an empty conversation only.
      expect(screen.queryByRole("button", { name: "Summarize Question 1" })).toBeNull();
    });

    it("keeps the conversation when the attempt is submitted, then gives feedback", async () => {
      sendMock.mockResolvedValueOnce({ ...REPLY, id: "r-1", content: "It asks for a count." });
      const { rerender } = await renderQuestionsOnly();
      await act(async () => typeAndSend("What does Q1 want?"));

      rerender(<ChatPanel submissionId="sub-1" attemptSaved questionHelp loadHistory={noHistory} />);

      expect(screen.queryByRole("heading", { name: "Questions only, until your attempt" })).toBeNull();
      expect(screen.getByText("It asks for a count.")).toBeDefined();
      expect(screen.getByPlaceholderText("Ask the tutor…")).toBeDefined();
    });

    it("lifts a lock from before the attempt once the attempt is in", async () => {
      sendMock.mockRejectedValueOnce(new ApiError("AI chat is not available for this submission", 403, "forbidden", null));
      const { rerender } = await renderQuestionsOnly();
      await act(async () => typeAndSend("What does Q1 want?"));
      expect(screen.getByText("AI chat is not available for this submission")).toBeDefined();

      rerender(<ChatPanel submissionId="sub-1" attemptSaved questionHelp loadHistory={noHistory} />);

      expect(screen.queryByText("AI chat is not available for this submission")).toBeNull();
      expect(screen.getByLabelText("Message the AI tutor")).toBeDefined();
    });
  });
});

describe("ChatPanel's first feedback", () => {
  const SINCE = "2026-12-05T12:00:00Z";
  const FEEDBACK: ChatMessage = {
    id: "fb-1",
    role: ChatRole.ASSISTANT,
    content: "Question 1 returns 0 for every word.",
    created_at: "2026-12-05T12:00:05Z",
  };

  async function renderAfterAttempt(props: Partial<Parameters<typeof ChatPanel>[0]> = {}) {
    render(
      <ChatPanel submissionId="sub-1" attemptSaved loadHistory={noHistory} feedbackSince={SINCE} {...props} />,
    );
    await act(async () => {});
  }

  it("asks for the tutor's feedback as soon as the attempt is in, and says when it's ready", async () => {
    const request = vi.fn().mockResolvedValue(FEEDBACK);
    const onFeedbackReady = vi.fn();
    await renderAfterAttempt({ requestFirstFeedback: request, onFeedbackReady });

    expect(request).toHaveBeenCalledTimes(1);
    expect(screen.getByText("Question 1 returns 0 for every word.")).toBeDefined();
    expect(onFeedbackReady).toHaveBeenLastCalledWith(true);
  });

  it("doesn't ask again when the feedback is already in the conversation", async () => {
    const request = vi.fn();
    await renderAfterAttempt({ requestFirstFeedback: request, loadHistory: () => Promise.resolve([FEEDBACK]) });

    expect(request).not.toHaveBeenCalled();
  });

  it("offers to try again when the tutor can't answer", async () => {
    const request = vi
      .fn()
      .mockRejectedValueOnce(new ApiError("The AI tutor is temporarily unavailable", 503, "unavailable", null))
      .mockResolvedValueOnce(FEEDBACK);
    const onFeedbackReady = vi.fn();
    await renderAfterAttempt({ requestFirstFeedback: request, onFeedbackReady });

    expect(screen.getByRole("alert").textContent).toContain("The AI tutor is temporarily unavailable");
    expect(onFeedbackReady).toHaveBeenLastCalledWith(false);
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Get feedback" }));
    });

    expect(screen.getByText("Question 1 returns 0 for every word.")).toBeDefined();
    expect(onFeedbackReady).toHaveBeenLastCalledWith(true);
  });
});
