import { describe, expect, it } from "vitest";

import { MOCK_DRAFT } from "@/features/assignment-setup/mock-draft";
import type { AssignmentListItem } from "@/lib/api-types";

import type { DashboardCourse } from "./dashboard-client";
import { buildTimeline, nextDue } from "./timeline";

const NOW = Date.parse("2026-12-01T12:00:00Z");

function assignment(id: string, fields: Partial<AssignmentListItem>): AssignmentListItem {
  return { ...MOCK_DRAFT, in_progress_count: 0, submitted_count: 0, id, title: id, ...fields };
}

const PUBLISHED = "2026-11-01T00:00:00Z";

const COURSES: DashboardCourse[] = [
  {
    id: "c1",
    title: "Intro",
    join_code: "AAAA-BBBB",
    student_count: 0,
    created_at: "2026-11-01T00:00:00Z",
    assignments: [
      assignment("old-draft", { published_at: null, created_at: "2026-11-10T00:00:00Z" }),
      assignment("due-later", { published_at: PUBLISHED, due_at: "2026-12-10T00:00:00Z" }),
      assignment("due-long-ago", { published_at: PUBLISHED, due_at: "2026-11-05T00:00:00Z" }),
    ],
  },
  {
    id: "c2",
    title: "Algorithms",
    join_code: "CCCC-DDDD",
    student_count: 0,
    created_at: "2026-11-01T00:00:00Z",
    assignments: [
      assignment("new-draft", { published_at: null, created_at: "2026-11-20T00:00:00Z" }),
      assignment("due-soon", { published_at: PUBLISHED, due_at: "2026-12-02T00:00:00Z" }),
      assignment("due-yesterday", { published_at: PUBLISHED, due_at: "2026-11-30T00:00:00Z" }),
      assignment("open-ended", { published_at: PUBLISHED, due_at: null }),
    ],
  },
];

const ids = (items: { assignment: AssignmentListItem }[]) => items.map((item) => item.assignment.id);

describe("buildTimeline", () => {
  it("sorts assignments from every course into their groups, each in a useful order", () => {
    const timeline = buildTimeline(COURSES, NOW);

    expect(ids(timeline.drafts)).toEqual(["new-draft", "old-draft"]);
    expect(ids(timeline.upcoming)).toEqual(["due-soon", "due-later"]);
    expect(ids(timeline.undated)).toEqual(["open-ended"]);
    expect(ids(timeline.past)).toEqual(["due-yesterday", "due-long-ago"]);
  });

  it("keeps each assignment's course title", () => {
    const [soonest] = buildTimeline(COURSES, NOW).upcoming;

    expect(soonest.courseTitle).toBe("Algorithms");
  });
});

describe("nextDue", () => {
  it("is the course's soonest upcoming assignment", () => {
    expect(nextDue(COURSES[0], NOW)?.id).toBe("due-later");
  });

  it("is null when nothing is coming up", () => {
    expect(nextDue({ ...COURSES[0], assignments: [] }, NOW)).toBeNull();
  });
});
