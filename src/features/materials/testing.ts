import type { MaterialListItem, MaterialOut } from "@/lib/api-types";

/** A material read into two topics, as the backend returns it. For tests. */
export const READY_MATERIAL: MaterialOut = {
  id: "m1",
  course_id: "c1",
  course_title: "MATH 1100",
  title: "Lecture 4 Measures of Center",
  status: "ready",
  error: null,
  pages_total: 12,
  pages_done: 12,
  topic_count: 2,
  published_at: null,
  created_at: "2026-12-04T15:00:00Z",
  topics: [
    {
      id: "t1",
      position: 1,
      title: "The mean",
      content: "The **mean** is the sum divided by the count: $\\bar{x} = \\frac{\\sum x}{n}$.",
      page_start: 2,
      page_end: 4,
      practice: [{ question: "What is the mean of 2, 4 and 9?", answer: "5" }],
    },
    {
      id: "t2",
      position: 2,
      title: "The median",
      content: "The middle value once the data is sorted.",
      page_start: 5,
      page_end: 5,
      practice: [],
    },
  ],
};

export const PROCESSING_MATERIAL: MaterialOut = {
  ...READY_MATERIAL,
  status: "processing",
  pages_total: 20,
  pages_done: 8,
  topic_count: 0,
  topics: [],
};

/** One material as the course's list shows it. For tests. */
export function listItem(overrides: Partial<MaterialListItem> = {}): MaterialListItem {
  const { id, course_id, title, status, error, pages_total, pages_done, topic_count, published_at, created_at } = READY_MATERIAL;
  return { id, course_id, title, status, error, pages_total, pages_done, topic_count, published_at, created_at, ...overrides };
}
