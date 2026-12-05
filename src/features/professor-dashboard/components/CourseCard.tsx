import Link from "next/link";

import { DueDate } from "@/components/DueDate";
import { buttonClassName } from "@/components/ui/Button";
import { assignmentSubmissionsRoute, courseInsightsRoute, courseMaterialsRoute, newAssignmentRoute } from "@/lib/constants";

import type { DashboardCourse } from "../dashboard-client";
import { nextDue } from "../timeline";
import { JoinCode } from "./JoinCode";
import { SubmissionProgress } from "./SubmissionProgress";

const LINK =
  "font-medium text-foreground underline underline-offset-4 hover:text-brand-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus";

const plural = (count: number, noun: string) => `${count} ${noun}${count === 1 ? "" : "s"}`;

function countsLabel(course: DashboardCourse): string {
  const drafts = course.assignments.filter((assignment) => assignment.published_at === null).length;
  const published = course.assignments.length - drafts;
  return [
    plural(course.student_count, "student"),
    course.assignments.length === 0 && "No assignments yet",
    published > 0 && `${published} published`,
    drafts > 0 && plural(drafts, "draft"),
  ]
    .filter(Boolean)
    .join(" · ");
}

interface CourseCardProps {
  course: DashboardCourse;
  /** When the dashboard opened, so "Next due" agrees with the timeline. */
  now: number;
}

/** One course at a glance: what's in it, what's due next, its join code and its actions. */
export function CourseCard({ course, now }: CourseCardProps) {
  const headingId = `course-${course.id}`;
  const next = nextDue(course, now);

  return (
    <section aria-labelledby={headingId} className="flex flex-col gap-3 rounded-lg border border-line bg-surface p-4">
      <div className="flex flex-col gap-0.5">
        <h3 id={headingId} className="font-serif text-headline">
          {course.title}
        </h3>
        <p className="text-footnote text-muted">{countsLabel(course)}</p>
      </div>
      <div className="flex flex-col gap-0.5 border-l-2 border-brand-text pl-3">
        <span className="text-caption font-semibold uppercase tracking-wide text-muted">Next due</span>
        {next?.due_at ? (
          <>
            <Link href={assignmentSubmissionsRoute(next.id)} className={`${LINK} text-callout`}>
              {next.title}
            </Link>
            <DueDate iso={next.due_at} className="text-footnote text-muted" />
            <span className="mt-1">
              <SubmissionProgress
                submitted={next.submitted_count}
                inProgress={next.in_progress_count}
                studentCount={course.student_count}
              />
            </span>
          </>
        ) : (
          <span className="text-callout text-muted">Nothing due</span>
        )}
      </div>
      <JoinCode code={course.join_code} />
      <div className="mt-auto flex flex-wrap gap-2">
        <Link href={newAssignmentRoute(course.id)} className={buttonClassName({ variant: "filled", size: "small" })}>
          New assignment
        </Link>
        <Link href={courseInsightsRoute(course.id)} className={buttonClassName({ variant: "tinted", size: "small" })}>
          Class insights
        </Link>
        <Link href={courseMaterialsRoute(course.id)} className={buttonClassName({ variant: "tinted", size: "small" })}>
          Materials
        </Link>
      </div>
    </section>
  );
}
