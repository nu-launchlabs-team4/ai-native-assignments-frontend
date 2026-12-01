import type { AssignmentListItem } from "@/lib/api-types";

import type { DashboardCourse } from "./dashboard-client";

/** One assignment on the timeline, with the course it belongs to. */
export interface TimelineItem {
  assignment: AssignmentListItem;
  courseTitle: string;
  /** Students in the course: how many could submit. */
  studentCount: number;
}

/** The professor's assignments, sorted into the timeline's groups. */
export interface Timeline {
  /** Not published yet, newest first: they go back to setup. */
  drafts: TimelineItem[];
  /** Published and due now or later, soonest first. */
  upcoming: TimelineItem[];
  /** Published with no due date, most recently published first. */
  undated: TimelineItem[];
  /** Published and past due, most recently due first. */
  past: TimelineItem[];
}

const byTime = (pick: (item: TimelineItem) => string) => (a: TimelineItem, b: TimelineItem) =>
  Date.parse(pick(a)) - Date.parse(pick(b));

/** Sorts every assignment in the courses into drafts, upcoming, undated and past, as of `now`. */
export function buildTimeline(courses: readonly DashboardCourse[], now: number): Timeline {
  const timeline: Timeline = { drafts: [], upcoming: [], undated: [], past: [] };
  for (const course of courses) {
    for (const assignment of course.assignments) {
      const item = { assignment, courseTitle: course.title, studentCount: course.student_count };
      const { published_at: publishedAt, due_at: dueAt } = assignment;
      if (publishedAt === null) timeline.drafts.push(item);
      else if (dueAt === null) timeline.undated.push(item);
      else if (Date.parse(dueAt) < now) timeline.past.push(item);
      else timeline.upcoming.push(item);
    }
  }
  timeline.drafts.sort(byTime((item) => item.assignment.created_at)).reverse();
  timeline.upcoming.sort(byTime((item) => item.assignment.due_at ?? ""));
  timeline.undated.sort(byTime((item) => item.assignment.published_at ?? "")).reverse();
  timeline.past.sort(byTime((item) => item.assignment.due_at ?? "")).reverse();
  return timeline;
}

/** The course's published assignment due soonest from `now`, if any. */
export function nextDue(course: DashboardCourse, now: number): AssignmentListItem | null {
  return buildTimeline([course], now).upcoming[0]?.assignment ?? null;
}
