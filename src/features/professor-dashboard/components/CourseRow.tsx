import Link from "next/link";

import { DueDate } from "@/components/DueDate";
import { assignmentSubmissionsRoute, courseInsightsRoute, courseMaterialsRoute, newAssignmentRoute } from "@/lib/constants";

import type { DashboardCourse } from "../dashboard-client";
import { nextDue } from "../timeline";

const LINK =
  "underline underline-offset-4 hover:text-brand-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus";

/** One course in the overview's short list: its size, what's due next and its actions. */
export function CourseRow({ course, now }: { course: DashboardCourse; now: number }) {
  const next = nextDue(course, now);
  const published = course.assignments.filter((assignment) => assignment.published_at !== null).length;

  return (
    <li className="flex flex-col gap-1 py-3 first:pt-0 last:pb-0">
      <h3 className="font-serif text-headline">{course.title}</h3>
      <p className="text-footnote text-muted">
        {course.student_count} {course.student_count === 1 ? "student" : "students"} · {published} published
      </p>
      <p className="text-footnote text-muted">
        {next?.due_at ? (
          <>
            Next:{" "}
            <Link href={assignmentSubmissionsRoute(next.id)} className={`${LINK} text-foreground`}>
              {next.title}
            </Link>
            {", due "}
            <DueDate iso={next.due_at} hideRelative />
          </>
        ) : (
          "Nothing due"
        )}
      </p>
      <p className="flex gap-4 text-footnote font-medium">
        <Link href={newAssignmentRoute(course.id)} className={`${LINK} text-foreground`}>
          New assignment
        </Link>
        <Link href={courseInsightsRoute(course.id)} className={`${LINK} text-foreground`}>
          Class insights
        </Link>
        <Link href={courseMaterialsRoute(course.id)} className={`${LINK} text-foreground`}>
          Materials
        </Link>
      </p>
    </li>
  );
}
