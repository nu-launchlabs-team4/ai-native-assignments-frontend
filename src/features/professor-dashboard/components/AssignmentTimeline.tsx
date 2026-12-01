"use client";

import Link from "next/link";
import { type ReactNode, useState } from "react";

import { DateTile } from "@/components/DateTile";
import { DueDate } from "@/components/DueDate";
import { SegmentedControl } from "@/components/ui/SegmentedControl";
import { assignmentSetupRoute, assignmentSubmissionsRoute } from "@/lib/constants";

import type { DashboardCourse } from "../dashboard-client";
import { buildTimeline, type TimelineItem } from "../timeline";
import { SubmissionProgress } from "./SubmissionProgress";

const ALL_COURSES = "all";
// Segments stay readable up to a few courses; past that, a menu.
const MAX_SEGMENTS = 3;
const SOON_MS = 7 * 24 * 60 * 60 * 1000;
const CREATED = new Intl.DateTimeFormat("en-US", { dateStyle: "medium", timeZone: "UTC" });
const TODAY = new Intl.DateTimeFormat("en-US", { weekday: "short", month: "short", day: "numeric" });

const LINK =
  "font-medium text-foreground underline underline-offset-4 hover:text-brand-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus";
// The rail runs down the middle of the date tiles (w-14), behind them.
const RAIL = "relative flex flex-col gap-3 before:absolute before:inset-y-2 before:left-7 before:w-px before:bg-line";

interface AssignmentTimelineProps {
  courses: readonly DashboardCourse[];
  /** When the dashboard opened: what's upcoming and what's past is decided once. */
  now: number;
}

/** Every assignment across the professor's courses, by due date, with drafts and past deadlines apart. */
export function AssignmentTimeline({ courses, now }: AssignmentTimelineProps) {
  const [courseId, setCourseId] = useState<string>(ALL_COURSES);
  const shown = courseId === ALL_COURSES ? courses : courses.filter((course) => course.id === courseId);
  const timeline = buildTimeline(shown, now);
  // The course tag only helps when more than one course is on screen.
  const showCourse = shown.length > 1;
  const empty = shown.every((course) => course.assignments.length === 0);

  return (
    <section aria-labelledby="timeline-heading" className="flex flex-col gap-4 rounded-lg border border-line bg-surface p-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 id="timeline-heading" className="text-headline">
          Assignments
        </h2>
        {courses.length > 1 && <CourseFilter courses={courses} value={courseId} onChange={setCourseId} />}
      </div>

      {empty ? (
        <p className="text-callout text-muted">No assignments yet. Use New assignment on a course to upload a PDF.</p>
      ) : (
        <>
          {timeline.drafts.length > 0 && (
            <Group title="In setup" hint="Students can't see these until you publish them.">
              <ul className="flex flex-col gap-2">
                {timeline.drafts.map((item) => (
                  <Row key={item.assignment.id} item={item} showCourse={showCourse}>
                    Created {CREATED.format(new Date(item.assignment.created_at))}
                  </Row>
                ))}
              </ul>
            </Group>
          )}

          <Group title="Upcoming">
            <div className="flex items-center gap-3">
              <span className="w-14 shrink-0 text-center text-caption font-semibold uppercase tracking-wide text-brand-text">
                Today
              </span>
              <span className="h-px flex-1 bg-brand" />
              <span className="text-caption text-muted">{TODAY.format(now)}</span>
            </div>
            {timeline.upcoming.length === 0 ? (
              <p className="pl-17 text-callout text-muted">Nothing due. Published assignments with a due date show up here.</p>
            ) : (
              <DatedList items={timeline.upcoming} now={now} showCourse={showCourse} />
            )}
          </Group>

          {timeline.undated.length > 0 && (
            <Group title="No due date">
              <ul className="flex flex-col gap-2">
                {timeline.undated.map((item) => (
                  <Row key={item.assignment.id} item={item} showCourse={showCourse}>
                    Published {CREATED.format(new Date(item.assignment.published_at ?? ""))}
                  </Row>
                ))}
              </ul>
            </Group>
          )}

          {timeline.past.length > 0 && (
            <details className="group">
              <summary className="flex cursor-pointer list-none items-center gap-2 rounded-md text-callout font-semibold text-muted hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus pointer-coarse:min-h-11">
                <span aria-hidden className="transition group-open:rotate-90 motion-reduce:transition-none">
                  ›
                </span>
                Past deadlines ({timeline.past.length})
              </summary>
              <div className="mt-3">
                <DatedList items={timeline.past} now={now} showCourse={showCourse} />
              </div>
            </details>
          )}
        </>
      )}
    </section>
  );
}

function Group({ title, hint, children }: { title: string; hint?: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-3">
      <div>
        <h3 className="text-callout font-semibold">{title}</h3>
        {hint && <p className="text-footnote text-muted">{hint}</p>}
      </div>
      {children}
    </div>
  );
}

/** Assignments with due dates on the rail, each behind a date tile. */
function DatedList({ items, now, showCourse }: { items: TimelineItem[]; now: number; showCourse: boolean }) {
  return (
    <ol className={RAIL}>
      {items.map((item) => {
        const dueAt = item.assignment.due_at ?? "";
        const msLeft = Date.parse(dueAt) - now;
        return (
          <Row
            key={item.assignment.id}
            item={item}
            showCourse={showCourse}
            tile={<DateTile iso={dueAt} highlight={msLeft >= 0 && msLeft < SOON_MS} />}
          >
            Due <DueDate iso={dueAt} />
          </Row>
        );
      })}
    </ol>
  );
}

interface RowProps {
  item: TimelineItem;
  showCourse: boolean;
  tile?: ReactNode;
  /** The line under the title: when it was created, or when it's due. */
  children: ReactNode;
}

function Row({ item, showCourse, tile, children }: RowProps) {
  const { assignment, courseTitle, studentCount } = item;
  const published = assignment.published_at !== null;
  // A draft goes back to setup; a published assignment opens its submissions.
  const href = published ? assignmentSubmissionsRoute(assignment.id) : assignmentSetupRoute(assignment.id);

  return (
    <li className="flex items-start gap-3">
      {tile}
      <div className="flex min-w-0 flex-1 flex-col gap-2 rounded-md bg-surface-muted px-3 py-2 sm:flex-row sm:items-center sm:justify-between sm:gap-6">
        <div className="flex min-w-0 flex-col">
          <Link href={href} className={LINK}>
            {assignment.title}
          </Link>
          <span className="text-footnote text-muted">
            {showCourse && `${courseTitle} · `}
            {children}
          </span>
        </div>
        {/* A fixed width, so the bars line up from row to row. */}
        {published && (
          <div className="sm:w-52 sm:shrink-0">
            <SubmissionProgress
              submitted={assignment.submitted_count}
              inProgress={assignment.in_progress_count}
              studentCount={studentCount}
            />
          </div>
        )}
      </div>
    </li>
  );
}

interface CourseFilterProps {
  courses: readonly DashboardCourse[];
  value: string;
  onChange: (courseId: string) => void;
}

/** Which course's assignments to show: segments for a few courses, a menu for more. */
function CourseFilter({ courses, value, onChange }: CourseFilterProps) {
  const options = [
    { value: ALL_COURSES, label: "All courses" },
    ...courses.map((course) => ({ value: course.id, label: course.title })),
  ];
  if (courses.length <= MAX_SEGMENTS) {
    return (
      <SegmentedControl
        legend="Show assignments from"
        hideLegend
        className="w-full sm:w-auto sm:min-w-80"
        segments={options}
        value={value}
        onChange={onChange}
      />
    );
  }
  return (
    <label className="flex items-center gap-2 text-footnote text-muted">
      Show
      <select
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="h-9 rounded-lg border border-field bg-surface px-2 text-callout text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus pointer-coarse:min-h-11"
      >
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </label>
  );
}
