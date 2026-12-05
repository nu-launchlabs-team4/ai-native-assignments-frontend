import type { MaterialListItem, MaterialOut, MaterialUpdate, PracticeQuestion, TopicOut } from "@/lib/api-types";
import { MATERIAL_PAGES_PER_CHUNK, MaterialStatus } from "@/lib/constants";

/** A topic while the professor edits it. `key` stays the same through edits, for React. */
export interface DraftTopic {
  key: string;
  title: string;
  content: string;
  page_start: number | null;
  page_end: number | null;
  practice: PracticeQuestion[];
}

export interface MaterialDraft {
  title: string;
  topics: DraftTopic[];
}

let newTopics = 0;

/** "Page 4", "Pages 4–6", or null when the topic has no pages (one the professor added). */
export function pageRange(topic: Pick<TopicOut, "page_start" | "page_end">): string | null {
  if (topic.page_start === null) return null;
  if (topic.page_end === null || topic.page_end === topic.page_start) return `Page ${topic.page_start}`;
  return `Pages ${topic.page_start}–${topic.page_end}`;
}

/** The material's topics, ready to edit. */
export function toDraft(material: MaterialOut): MaterialDraft {
  return {
    title: material.title,
    topics: material.topics.map((topic) => ({
      key: topic.id,
      title: topic.title,
      content: topic.content,
      page_start: topic.page_start,
      page_end: topic.page_end,
      practice: topic.practice.map((entry) => ({ ...entry })),
    })),
  };
}

/** An empty topic the professor adds at the end. */
export function newTopic(): DraftTopic {
  newTopics += 1;
  return { key: `new-${newTopics}`, title: "", content: "", page_start: null, page_end: null, practice: [] };
}

/** What PATCH /materials/{id} takes, trimmed the way the backend checks it. */
export function toUpdateBody(draft: MaterialDraft): MaterialUpdate {
  return {
    title: draft.title.trim(),
    topics: draft.topics.map(({ title, content, page_start, page_end, practice }) => ({
      title: title.trim(),
      content,
      page_start,
      page_end,
      practice: practice.map((entry) => ({ question: entry.question.trim(), answer: entry.answer.trim() })),
    })),
  };
}

/** The first thing to fix before saving, said the way the professor would fix it, or null. */
export function draftProblem(draft: MaterialDraft): string | null {
  if (!draft.title.trim()) return "Give the material a title.";
  if (draft.topics.length === 0) return "Keep at least one topic.";
  for (const [index, topic] of draft.topics.entries()) {
    const name = `Topic ${index + 1}`;
    if (!topic.title.trim()) return `${name} needs a title.`;
    if (topic.practice.some((entry) => !entry.question.trim() || !entry.answer.trim())) {
      return `${name} has a practice question without its question or answer. Fill it in or remove it.`;
    }
  }
  return null;
}

/** What the professor reads while the PDF is being read, such as "Reading pages 9–16 of 42…". */
export function progressText(material: Pick<MaterialListItem, "pages_done" | "pages_total">, ): string {
  const total = material.pages_total;
  if (total === 0) return "Reading your PDF…";
  const from = material.pages_done + 1;
  if (from > total) return "Saving the topics…";
  const to = Math.min(material.pages_done + MATERIAL_PAGES_PER_CHUNK, total);
  return from === to ? `Reading page ${from} of ${total}…` : `Reading pages ${from}–${to} of ${total}…`;
}

export type MaterialBadge = "Reading" | "Reading failed" | "Draft" | "Published";

/** The one word the list shows for where a material is. */
export function materialBadge(material: Pick<MaterialListItem, "status" | "published_at">): MaterialBadge {
  if (material.status === MaterialStatus.PROCESSING) return "Reading";
  if (material.status === MaterialStatus.FAILED) return "Reading failed";
  return material.published_at === null ? "Draft" : "Published";
}
