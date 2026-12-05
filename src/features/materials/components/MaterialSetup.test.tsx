import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { ApiError } from "@/lib/api";
import type { MaterialOut } from "@/lib/api-types";
import { MATERIAL_POLL_INTERVAL_MS } from "@/lib/constants";

import type { MaterialsClient } from "../materials-client";
import { PROCESSING_MATERIAL, READY_MATERIAL } from "../testing";
import { MaterialSetup } from "./MaterialSetup";

const push = vi.fn();
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push, replace: vi.fn(), refresh: vi.fn() }),
  usePathname: () => "/professor/materials/m1",
}));

function fakeClient(overrides: Partial<MaterialsClient> = {}): MaterialsClient {
  return {
    course: vi.fn(),
    list: vi.fn(),
    upload: vi.fn(),
    get: vi.fn().mockResolvedValue(READY_MATERIAL),
    save: vi.fn().mockResolvedValue(READY_MATERIAL),
    publish: vi.fn().mockResolvedValue({ ...READY_MATERIAL, published_at: "2026-12-04T16:00:00Z" }),
    retry: vi.fn().mockResolvedValue(PROCESSING_MATERIAL),
    remove: vi.fn().mockResolvedValue(undefined),
    pdfLink: vi.fn().mockResolvedValue("https://files.example/lecture.pdf"),
    ...overrides,
  };
}

function renderSetup(material: MaterialOut = READY_MATERIAL, client = fakeClient()) {
  render(<MaterialSetup initialMaterial={material} client={client} />);
  return client;
}

const click = (name: string | RegExp) =>
  act(async () => {
    fireEvent.click(screen.getByRole("button", { name }));
  });

describe("MaterialSetup", () => {
  afterEach(() => {
    vi.useRealTimers();
    push.mockReset();
  });

  it("shows the reading's progress, then the topics once they're ready", async () => {
    vi.useFakeTimers();
    const client = renderSetup(PROCESSING_MATERIAL);

    expect(screen.getByRole("heading", { name: "Reading your PDF" })).toBeDefined();
    expect(screen.getByRole("status").textContent).toBe("Reading pages 9–16 of 20…");

    await act(async () => {
      await vi.advanceTimersByTimeAsync(MATERIAL_POLL_INTERVAL_MS);
    });

    expect(client.get).toHaveBeenCalledWith("m1");
    expect(screen.getByRole("heading", { name: /Topic 1/ })).toBeDefined();
    expect(screen.getByLabelText("Topic 1 title")).toHaveProperty("value", "The mean");
    expect(screen.queryByRole("heading", { name: "Reading your PDF" })).toBeNull();
  });

  it("keeps checking after a failed check", async () => {
    vi.useFakeTimers();
    const get = vi.fn().mockRejectedValueOnce(new Error("offline")).mockResolvedValue(READY_MATERIAL);
    renderSetup(PROCESSING_MATERIAL, fakeClient({ get }));

    await act(async () => {
      await vi.advanceTimersByTimeAsync(MATERIAL_POLL_INTERVAL_MS);
    });
    expect(screen.getByText("Couldn't check on the reading just now. Trying again…")).toBeDefined();

    await act(async () => {
      await vi.advanceTimersByTimeAsync(MATERIAL_POLL_INTERVAL_MS);
    });
    expect(get).toHaveBeenCalledTimes(2);
    expect(screen.getByLabelText("Topic 1 title")).toBeDefined();
  });

  it("says why reading failed and tries again", async () => {
    const client = renderSetup({ ...PROCESSING_MATERIAL, status: "failed", error: "The AI is unavailable. Try again." });

    expect(screen.getByText("The AI is unavailable. Try again.")).toBeDefined();
    await click("Try again");

    expect(client.retry).toHaveBeenCalledWith("m1");
    expect(screen.getByRole("heading", { name: "Reading your PDF" })).toBeDefined();
  });

  it("previews each topic the way students read it, and edits its Markdown", () => {
    renderSetup();
    const topic = screen.getByRole("region", { name: /Topic 1/ });

    expect(within(topic).getByText("mean", { selector: "strong" })).toBeDefined();
    fireEvent.click(within(topic).getByRole("radio", { name: "Edit" }));
    fireEvent.change(within(topic).getByLabelText("Topic 1 content (Markdown)"), { target: { value: "## New" } });
    fireEvent.click(within(topic).getByRole("radio", { name: "Preview" }));

    expect(within(topic).getByRole("heading", { name: "New" })).toBeDefined();
  });

  it("saves every edit: title, topic order, topics and practice questions", async () => {
    const client = renderSetup();

    fireEvent.change(screen.getByLabelText("Title"), { target: { value: "Lecture 4" } });
    fireEvent.click(screen.getByRole("button", { name: "Move Topic 2 up" }));
    const first = screen.getByRole("region", { name: /Topic 1/ });
    fireEvent.click(within(first).getByRole("button", { name: "Add practice question" }));
    fireEvent.change(within(first).getByLabelText("Question 1"), { target: { value: "Why sort first?" } });
    fireEvent.change(within(first).getByLabelText("Answer"), { target: { value: "To find the middle." } });
    await click("Save draft");

    expect(client.save).toHaveBeenCalledWith("m1", {
      title: "Lecture 4",
      topics: [
        {
          title: "The median",
          content: "The middle value once the data is sorted.",
          page_start: 5,
          page_end: 5,
          practice: [{ question: "Why sort first?", answer: "To find the middle." }],
        },
        expect.objectContaining({ title: "The mean", page_start: 2, page_end: 4 }),
      ],
    });
    expect(screen.getByRole("status").textContent).toBe("Draft saved.");
  });

  it("adds and removes topics", async () => {
    const client = renderSetup();

    fireEvent.click(screen.getByRole("button", { name: "Remove Topic 1" }));
    fireEvent.click(screen.getByRole("button", { name: "Add topic" }));
    fireEvent.change(screen.getByLabelText("Topic 2 title"), { target: { value: "Summary" } });
    await click("Save draft");

    const body = vi.mocked(client.save).mock.calls[0][1];
    expect(body.topics.map((topic) => topic.title)).toEqual(["The median", "Summary"]);
    expect(body.topics[1]).toMatchObject({ page_start: null, content: "" });
  });

  it("says what to fix instead of saving an incomplete topic", async () => {
    const client = renderSetup();

    fireEvent.change(screen.getByLabelText("Topic 2 title"), { target: { value: " " } });
    await click("Save draft");

    expect(screen.getByRole("alert").textContent).toContain("Topic 2 needs a title.");
    expect(client.save).not.toHaveBeenCalled();
  });

  it("asks before publishing, saves first, then publishes", async () => {
    const client = renderSetup();

    await click("Publish");
    expect(client.publish).not.toHaveBeenCalled();
    await click("Yes, publish");

    expect(client.save).toHaveBeenCalled();
    expect(client.publish).toHaveBeenCalledWith("m1");
    expect(screen.getByRole("status").textContent).toBe("Students in this course can now read it.");
    expect(screen.getByText("Published")).toBeDefined();
    expect(screen.getByRole("button", { name: "Save changes" })).toBeDefined();
  });

  it("shows the backend's message when saving fails, and keeps the edits", async () => {
    const save = vi.fn().mockRejectedValue(new ApiError("Too many requests", 429, "rate_limited", null));
    renderSetup(READY_MATERIAL, fakeClient({ save }));

    fireEvent.change(screen.getByLabelText("Title"), { target: { value: "Edited" } });
    await click("Save draft");

    expect(screen.getByRole("alert").textContent).toContain("Too many requests");
    expect(screen.getByLabelText("Title")).toHaveProperty("value", "Edited");
  });

  it("opens the original PDF in a new tab", async () => {
    const open = vi.spyOn(window, "open").mockReturnValue(null);
    renderSetup();

    await click(/Open original PDF/);

    expect(open).toHaveBeenCalledWith("https://files.example/lecture.pdf", "_blank", "noopener,noreferrer");
    open.mockRestore();
  });

  it("deletes after asking, then goes back to the course's materials", async () => {
    const client = renderSetup();

    await click("Delete material…");
    await click("Yes, delete");

    expect(client.remove).toHaveBeenCalledWith("m1");
    expect(push).toHaveBeenCalledWith("/professor/courses/c1/materials");
  });
});
