import { describe, expect, it } from "vitest";

import { draftProblem, materialBadge, newTopic, pageRange, progressText, toDraft, toUpdateBody } from "./materials";
import { READY_MATERIAL } from "./testing";

describe("pageRange", () => {
  it("says one page or a range, and nothing for a topic without pages", () => {
    expect(pageRange({ page_start: 4, page_end: 4 })).toBe("Page 4");
    expect(pageRange({ page_start: 4, page_end: null })).toBe("Page 4");
    expect(pageRange({ page_start: 4, page_end: 6 })).toBe("Pages 4–6");
    expect(pageRange({ page_start: null, page_end: null })).toBeNull();
  });
});

describe("progressText", () => {
  it("names the pages being read now", () => {
    expect(progressText({ pages_done: 0, pages_total: 42 })).toBe("Reading pages 1–8 of 42…");
    expect(progressText({ pages_done: 40, pages_total: 42 })).toBe("Reading pages 41–42 of 42…");
    expect(progressText({ pages_done: 8, pages_total: 9 })).toBe("Reading page 9 of 9…");
    expect(progressText({ pages_done: 12, pages_total: 12 })).toBe("Saving the topics…");
    expect(progressText({ pages_done: 0, pages_total: 0 })).toBe("Reading your PDF…");
  });
});

describe("materialBadge", () => {
  it("says where the material is", () => {
    expect(materialBadge({ status: "processing", published_at: null })).toBe("Reading");
    expect(materialBadge({ status: "failed", published_at: null })).toBe("Reading failed");
    expect(materialBadge({ status: "ready", published_at: null })).toBe("Draft");
    expect(materialBadge({ status: "ready", published_at: "2026-12-04T16:00:00Z" })).toBe("Published");
  });
});

describe("drafts", () => {
  it("round-trips the topics into what PATCH takes, trimmed", () => {
    const draft = toDraft(READY_MATERIAL);
    draft.title = "  Lecture 4  ";
    draft.topics[0].practice[0].answer = " 5 ";

    const body = toUpdateBody(draft);

    expect(body.title).toBe("Lecture 4");
    expect(body.topics.map((topic) => topic.title)).toEqual(["The mean", "The median"]);
    expect(body.topics[0]).toMatchObject({ page_start: 2, page_end: 4 });
    expect(body.topics[0].practice).toEqual([{ question: "What is the mean of 2, 4 and 9?", answer: "5" }]);
  });

  it("doesn't change the material it was made from", () => {
    const draft = toDraft(READY_MATERIAL);
    draft.topics[0].practice[0].answer = "changed";

    expect(READY_MATERIAL.topics[0].practice[0].answer).toBe("5");
  });

  it("gives each new topic its own key", () => {
    expect(newTopic().key).not.toBe(newTopic().key);
  });

  it("names the first thing to fix", () => {
    const draft = toDraft(READY_MATERIAL);
    expect(draftProblem(draft)).toBeNull();
    expect(draftProblem({ ...draft, title: " " })).toBe("Give the material a title.");
    expect(draftProblem({ ...draft, topics: [] })).toBe("Keep at least one topic.");
    expect(draftProblem({ ...draft, topics: [draft.topics[0], { ...draft.topics[1], title: "" }] })).toBe(
      "Topic 2 needs a title.",
    );
    expect(
      draftProblem({ ...draft, topics: [{ ...draft.topics[0], practice: [{ question: "Why?", answer: " " }] }] }),
    ).toBe("Topic 1 has a practice question without its question or answer. Fill it in or remove it.");
  });
});
