import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import type { StudentMaterialsClient } from "../materials-client";
import { READY_MATERIAL } from "../testing";
import { MaterialReader } from "./MaterialReader";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn() }),
  usePathname: () => "/student/materials/m1",
}));

function fakeClient(): StudentMaterialsClient {
  return {
    courses: vi.fn(),
    course: vi.fn(),
    list: vi.fn(),
    get: vi.fn(),
    pdfLink: vi.fn().mockResolvedValue("https://files.example/lecture.pdf"),
    history: vi.fn().mockResolvedValue({ messages: [] }),
    ask: vi.fn().mockResolvedValue({ message_id: "r1", reply: "Here's how." }),
  };
}

async function renderReader(client = fakeClient()) {
  render(<MaterialReader material={READY_MATERIAL} client={client} />);
  await screen.findByText(/Select any passage in the lecture/);
  return client;
}

function selectText(element: Element) {
  const range = document.createRange();
  range.selectNodeContents(element);
  range.getBoundingClientRect = () => ({ top: 100, bottom: 120, left: 40, right: 300 }) as DOMRect;
  const selection = document.getSelection()!;
  selection.removeAllRanges();
  selection.addRange(range);
  act(() => {
    document.dispatchEvent(new Event("selectionchange"));
  });
}

describe("MaterialReader", () => {
  afterEach(() => document.getSelection()?.removeAllRanges());

  it("shows every topic, with its pages and math, and a list to jump between them", async () => {
    await renderReader();

    expect(screen.getByRole("heading", { level: 1, name: "Lecture 4 Measures of Center" })).toBeDefined();
    const nav = screen.getByRole("navigation", { name: "Topics" });
    expect(within(nav).getAllByRole("link").map((link) => link.textContent)).toEqual(["1The mean", "2The median"]);
    expect(screen.getByRole("heading", { level: 2, name: "The mean" })).toBeDefined();
    expect(screen.getByRole("button", { name: /Open pages 2–4 in the PDF/ })).toBeDefined();
    expect(screen.getByRole("link", { name: "← MATH 1100" }).getAttribute("href")).toBe("/student/courses/c1");
  });

  it("jumps to a topic and moves focus to its heading", async () => {
    await renderReader();

    fireEvent.click(within(screen.getByRole("navigation", { name: "Topics" })).getByRole("link", { name: /The median/ }));

    expect(Element.prototype.scrollIntoView).toHaveBeenCalled();
    expect(document.activeElement).toBe(screen.getByRole("heading", { level: 2, name: "The median" }));
  });

  it("keeps practice answers hidden until asked for", async () => {
    await renderReader();
    const answer = screen.getByText("5");

    expect(answer.closest("details")?.open).toBe(false);
    fireEvent.click(screen.getByText("Show answer"));
    expect(answer.closest("details")?.open).toBe(true);
  });

  it("asks the tutor about a practice question", async () => {
    await renderReader();

    fireEvent.click(screen.getByRole("button", { name: /Ask AI about this.*practice question 1/ }));

    expect(screen.getByText("Asking about Topic 1: The mean")).toBeDefined();
    expect(screen.getByText("What is the mean of 2, 4 and 9?", { selector: "blockquote" })).toBeDefined();
    expect(document.activeElement).toBe(screen.getByLabelText("Message the AI tutor"));
  });

  it("offers Ask AI beside a selected passage, then asks with it and its topic", async () => {
    const client = await renderReader();

    selectText(screen.getByText("The middle value once the data is sorted."));
    fireEvent.click(screen.getByRole("button", { name: "Ask AI" }));

    expect(screen.getByText("Asking about Topic 2: The median")).toBeDefined();
    expect(screen.queryByRole("button", { name: "Ask AI" })).toBeNull();
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Explain this" }));
    });
    expect(client.ask).toHaveBeenCalledWith("m1", {
      message: "Explain this",
      quote: "The middle value once the data is sorted.",
      topic_id: "t2",
    });
  });

  it("asks about the selection from the tutor's header too, for the keyboard", async () => {
    await renderReader();
    const button = screen.getByRole("button", { name: "Ask about selection" });
    expect(button).toHaveProperty("disabled", true);

    selectText(screen.getByText("The middle value once the data is sorted."));
    fireEvent.click(button);

    expect(screen.getByText("Asking about Topic 2: The median")).toBeDefined();
  });

  it("puts the tidied passage and its topic on a drag, for the tutor to take", async () => {
    await renderReader();
    const paragraph = screen.getByText("The middle value once the data is sorted.");
    selectText(paragraph);
    const data: Record<string, string> = {};
    const dataTransfer = { setData: (type: string, value: string) => (data[type] = value) };

    fireEvent.dragStart(paragraph, { dataTransfer });

    expect(data).toEqual({
      "text/plain": "The middle value once the data is sorted.",
      "application/x-material-topic": "t2",
    });
  });

  it("drags a topic from the list as its title, not the link", async () => {
    await renderReader();
    const link = within(screen.getByRole("navigation", { name: "Topics" })).getByRole("link", { name: /The median/ });
    // What the browser puts on a dragged link before the page's handler runs.
    const data: Record<string, string> = {
      "text/uri-list": "http://localhost/#topic-t2",
      "text/plain": "http://localhost/#topic-t2",
    };
    const dataTransfer = {
      clearData: () => Object.keys(data).forEach((type) => delete data[type]),
      setData: (type: string, value: string) => (data[type] = value),
    };

    fireEvent.dragStart(link, { dataTransfer });

    expect(data).toEqual({ "text/plain": "The median", "application/x-material-topic": "t2" });
  });
});
