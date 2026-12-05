import { act, fireEvent, render, screen } from "@testing-library/react";
import { type Mock, describe, expect, it, vi } from "vitest";

import { ApiError } from "@/lib/api";
import type { MaterialChatHistoryOut } from "@/lib/api-types";

import type { StudentMaterialsClient } from "../materials-client";
import type { Passage } from "../selection";
import { MaterialChatPanel } from "./MaterialChatPanel";

const push = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ push }) }));

const PASSAGE: Passage = { text: "Outliers pull the mean.", topicId: "t2", clipped: false };
const EMPTY: MaterialChatHistoryOut = { messages: [] };

type History = StudentMaterialsClient["history"];
type Ask = StudentMaterialsClient["ask"];

function renderPanel({
  passage = null as Passage | null,
  history = vi.fn<History>().mockResolvedValue(EMPTY),
  ask = vi.fn<Ask>().mockResolvedValue({ message_id: "r1", reply: "It drags the **mean** toward it." }),
  askSelection,
}: {
  passage?: Passage | null;
  history?: Mock<History>;
  ask?: Mock<Ask>;
  askSelection?: { available: boolean; onAsk: () => void };
} = {}) {
  const onPassageChange = vi.fn();
  const view = render(
    <MaterialChatPanel
      materialId="m1"
      client={{ history, ask }}
      passage={passage}
      onPassageChange={onPassageChange}
      topicName={(id) => (id === "t2" ? "Topic 2: Outliers" : null)}
      askSelection={askSelection}
    />,
  );
  return { history, ask, onPassageChange, view };
}

describe("MaterialChatPanel", () => {
  it("shows the student's conversation so far, with the passage each question was about", async () => {
    const history = vi.fn<History>().mockResolvedValue({
      messages: [
        { id: "1", role: "student", content: "Why?", quote: "The median resists outliers.", topic_id: "t2", created_at: "2026-12-04T10:00:00Z" },
        { id: "2", role: "assistant", content: "Because it only looks at the middle.", quote: null, topic_id: null, created_at: "2026-12-04T10:00:05Z" },
      ],
    });
    renderPanel({ history });

    expect(await screen.findByText("Because it only looks at the middle.")).toBeDefined();
    expect(screen.getByText("The median resists outliers.").closest("blockquote")).not.toBeNull();
    expect(history).toHaveBeenCalledWith("m1");
  });

  it("scrolls only the conversation to its newest message, never the page around it", async () => {
    const scrollIntoView = vi.mocked(Element.prototype.scrollIntoView);
    scrollIntoView.mockClear();
    const height = vi.spyOn(HTMLElement.prototype, "scrollHeight", "get").mockReturnValue(640);
    renderPanel({
      history: vi.fn<History>().mockResolvedValue({
        messages: [{ id: "1", role: "assistant", content: "Hello", quote: null, topic_id: null, created_at: "2026-12-04T10:00:00Z" }],
      }),
    });

    await screen.findByText("Hello");

    expect(screen.getByRole("log").scrollTop).toBe(640);
    expect(scrollIntoView).not.toHaveBeenCalled();
    height.mockRestore();
  });

  it("says how to ask before the first question", async () => {
    renderPanel();
    expect(await screen.findByText(/Select any passage in the lecture and choose Ask AI, or drag it here/)).toBeDefined();
  });

  it("sends the question with the passage and its topic, then shows the reply", async () => {
    const { ask, onPassageChange } = renderPanel({ passage: PASSAGE });
    await screen.findByText(/Select any passage/);

    expect(screen.getByText("Asking about Topic 2: Outliers")).toBeDefined();
    fireEvent.change(screen.getByLabelText("Message the AI tutor"), { target: { value: "Why does it move?" } });
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Send" }));
    });

    expect(ask).toHaveBeenCalledWith("m1", { message: "Why does it move?", quote: PASSAGE.text, topic_id: "t2" });
    expect(onPassageChange).toHaveBeenCalledWith(null);
    expect(screen.getByText("mean", { selector: "strong" })).toBeDefined();
  });

  it("sends a quick question about the passage in one click", async () => {
    const { ask } = renderPanel({ passage: PASSAGE });
    await screen.findByText(/Select any passage/);

    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Explain it more simply" }));
    });

    expect(ask).toHaveBeenCalledWith("m1", { message: "Explain it more simply", quote: PASSAGE.text, topic_id: "t2" });
  });

  it("asks about the lecture with no passage too", async () => {
    const { ask } = renderPanel();
    await screen.findByText(/Select any passage/);

    expect(screen.queryByRole("group", { name: "Quick questions about the passage" })).toBeNull();
    fireEvent.change(screen.getByLabelText("Message the AI tutor"), { target: { value: "What is skew?" } });
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Send" }));
    });

    expect(ask).toHaveBeenCalledWith("m1", { message: "What is skew?", quote: null, topic_id: null });
  });

  it("gives the question and its passage back when sending fails", async () => {
    const ask = vi.fn<Ask>().mockRejectedValue(new ApiError("The AI tutor is temporarily unavailable", 503, "unavailable", null));
    const { onPassageChange } = renderPanel({ passage: PASSAGE, ask });
    await screen.findByText(/Select any passage/);

    fireEvent.change(screen.getByLabelText("Message the AI tutor"), { target: { value: "Why?" } });
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Send" }));
    });

    expect(screen.getByRole("alert").textContent).toContain("The AI tutor is temporarily unavailable");
    expect(screen.getByLabelText("Message the AI tutor")).toHaveProperty("value", "Why?");
    expect(onPassageChange).toHaveBeenLastCalledWith(PASSAGE);
  });

  it("sends the student to log in when the session has ended", async () => {
    const ask = vi.fn<Ask>().mockRejectedValue(new ApiError("Session expired", 401, "unauthorized", null));
    renderPanel({ passage: PASSAGE, ask });
    await screen.findByText(/Select any passage/);

    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Explain this" }));
    });

    expect(push).toHaveBeenCalledWith("/login");
  });

  it("takes a passage dropped on it", async () => {
    const { onPassageChange, view } = renderPanel();
    await screen.findByText(/Select any passage/);
    const data: Record<string, string> = { "text/plain": "  The median is the middle.  ", "application/x-material-topic": "t2" };
    const dataTransfer = { types: Object.keys(data), getData: (type: string) => data[type] ?? "", dropEffect: "none" };
    const zone = view.container.firstElementChild!;

    fireEvent.dragOver(zone, { dataTransfer });
    expect(screen.getByText("Drop to ask about this")).toBeDefined();
    fireEvent.drop(zone, { dataTransfer });

    expect(onPassageChange).toHaveBeenCalledWith({ text: "The median is the middle.", topicId: "t2", clipped: false });
    expect(screen.queryByText("Drop to ask about this")).toBeNull();
  });

  it("removes the passage", async () => {
    const { onPassageChange } = renderPanel({ passage: PASSAGE });
    await screen.findByText(/Select any passage/);

    fireEvent.click(screen.getByRole("button", { name: "Remove the passage" }));

    expect(onPassageChange).toHaveBeenCalledWith(null);
  });

  it("asks about the reader's selection from the keyboard, once there is one", async () => {
    const onAsk = vi.fn();
    const { view } = renderPanel({ askSelection: { available: false, onAsk } });
    await screen.findByText(/Select any passage/);

    expect(screen.getByRole("button", { name: "Ask about selection" })).toHaveProperty("disabled", true);
    view.rerender(
      <MaterialChatPanel
        materialId="m1"
        client={{ history: vi.fn().mockResolvedValue(EMPTY), ask: vi.fn() }}
        passage={null}
        onPassageChange={vi.fn()}
        topicName={() => null}
        askSelection={{ available: true, onAsk }}
      />,
    );
    fireEvent.click(screen.getByRole("button", { name: "Ask about selection" }));

    expect(onAsk).toHaveBeenCalledOnce();
  });

  it("lets the student try loading the conversation again", async () => {
    const history = vi.fn<History>().mockRejectedValueOnce(new Error("offline")).mockResolvedValue(EMPTY);
    renderPanel({ history });

    expect((await screen.findByRole("alert")).textContent).toContain("Couldn't load your conversation.");
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Try again" }));
    });

    expect(history).toHaveBeenCalledTimes(2);
    expect(screen.queryByRole("alert")).toBeNull();
  });
});
