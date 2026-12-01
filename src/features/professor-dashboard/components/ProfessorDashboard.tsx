"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";

import { Button } from "@/components/ui/Button";
import { TabBar, tabId } from "@/components/ui/TabBar";
import { AttentionList } from "@/features/analytics/components/AttentionList";
import { ApiError } from "@/lib/api";
import { DashboardTab, professorDashboardRoute } from "@/lib/constants";

import { createCourse, type DashboardCourse, loadCourses } from "../dashboard-client";
import { DASHBOARD_TABS, useDashboardTab } from "../use-dashboard-tab";
import { AssignmentTimeline } from "./AssignmentTimeline";
import { CourseCard } from "./CourseCard";
import { CourseRow } from "./CourseRow";
import { NewCourseForm } from "./NewCourseForm";

type LoadState =
  | { kind: "loading" }
  // `now` is when the courses loaded: what's upcoming and what's past is decided then.
  | { kind: "ready"; courses: DashboardCourse[]; now: number }
  | { kind: "error"; message: string };

const FALLBACK_ERROR = "Couldn't load your courses.";
const PANEL_ID = "dashboard-panel";

// Loaded in the browser: server-side calls can't send the session cookie yet (#3).
/**
 * The professor's home, in tabs: an overview with everything, then the assignments timeline, the
 * courses and what needs attention, each on its own. Reads `?tab=`, so render it inside Suspense.
 */
export function ProfessorDashboard() {
  const [state, setState] = useState<LoadState>({ kind: "loading" });
  const [tab, selectTab] = useDashboardTab();

  const load = useCallback(async (): Promise<LoadState> => {
    try {
      // Read here, in the effect, not while rendering: Cache Components would prerender it.
      return { kind: "ready", courses: await loadCourses(), now: Date.now() };
    } catch (caught) {
      return { kind: "error", message: caught instanceof ApiError ? caught.message : FALLBACK_ERROR };
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    load().then((next) => {
      if (!cancelled) setState(next);
    });
    return () => {
      cancelled = true;
    };
  }, [load]);

  async function retry() {
    setState({ kind: "loading" });
    setState(await load());
  }

  async function addCourse(title: string) {
    const course = await createCourse(title);
    setState((current) => (current.kind === "ready" ? { ...current, courses: [...current.courses, course] } : current));
  }

  return (
    <div className="flex flex-col gap-6">
      <TabBar label="Dashboard sections" tabs={DASHBOARD_TABS} value={tab} onChange={selectTab} panelId={PANEL_ID} />
      <div role="tabpanel" id={PANEL_ID} aria-labelledby={tabId(PANEL_ID, tab)}>
        <TabContent tab={tab} state={state} onRetry={retry} onCreate={addCourse} />
      </div>
    </div>
  );
}

interface PanelProps {
  state: LoadState;
  onRetry: () => void;
  onCreate: (title: string) => Promise<void>;
}

function TabContent({ tab, ...panel }: PanelProps & { tab: DashboardTab }) {
  switch (tab) {
    case DashboardTab.OVERVIEW:
      return <Overview {...panel} />;
    case DashboardTab.ASSIGNMENTS:
      return <AssignmentsPanel {...panel} />;
    case DashboardTab.COURSES:
      return <CoursesPanel {...panel} wide />;
    case DashboardTab.ATTENTION:
      return <AttentionList />;
  }
}

/** Everything at once: the timeline, with what needs attention and the courses beside it. */
function Overview(panel: PanelProps) {
  const { state } = panel;
  // Until there's an assignment list to show, the courses take the whole width.
  const showTimeline = state.kind === "loading" || (state.kind === "ready" && state.courses.length > 0);

  return (
    // Reading order (and the phone layout): what needs attention, the timeline, then the courses.
    // Wide screens: the timeline on the left, the other two stacked beside it.
    <div
      className={`grid gap-6 xl:items-start ${showTimeline ? "xl:grid-cols-[minmax(0,1fr)_24rem] xl:grid-rows-[auto_1fr]" : ""}`}
    >
      <div className="min-w-0 xl:col-start-2 xl:row-start-1">
        <AttentionList />
      </div>
      {showTimeline && (
        <div className="min-w-0 xl:col-start-1 xl:row-span-2 xl:row-start-1">
          <AssignmentsPanel {...panel} />
        </div>
      )}
      <div className="min-w-0 xl:col-start-2 xl:row-start-2">
        <CourseShortList {...panel} />
      </div>
    </div>
  );
}

/** The overview's courses: one short row each, with the full cards a click away on Courses. */
function CourseShortList(panel: PanelProps) {
  const { state } = panel;
  // Loading, an error, or no course yet (where the add form is the point): the full panel.
  if (state.kind !== "ready" || state.courses.length === 0) return <CoursesPanel {...panel} />;

  return (
    <section aria-labelledby="courses-heading" className="flex flex-col gap-3 rounded-lg border border-line bg-surface p-4">
      <div className="flex items-baseline justify-between gap-3">
        <h2 id="courses-heading" className="text-headline">
          Your courses
        </h2>
        <Link
          href={professorDashboardRoute(DashboardTab.COURSES)}
          className="text-footnote font-medium text-foreground underline underline-offset-4 hover:text-brand-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
        >
          Manage courses
        </Link>
      </div>
      <ul className="flex flex-col divide-y divide-line">
        {state.courses.map((course) => (
          <CourseRow key={course.id} course={course} now={state.now} />
        ))}
      </ul>
    </section>
  );
}

function AssignmentsPanel({ state, onRetry }: PanelProps) {
  switch (state.kind) {
    case "loading":
      return <div className="h-96 rounded-lg bg-line motion-safe:animate-pulse" />;
    case "error":
      return <LoadError message={state.message} onRetry={onRetry} />;
    case "ready":
      return state.courses.length === 0 ? (
        <p className="rounded-lg border border-line bg-surface p-4 text-body text-muted">
          Add a course first, then upload an assignment PDF into it.
        </p>
      ) : (
        <AssignmentTimeline courses={state.courses} now={state.now} />
      );
  }
}

function LoadError({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <div role="alert" className="flex flex-col items-start gap-3 rounded-lg border border-line bg-surface p-4">
      <p className="text-body">{message}</p>
      <Button variant="tinted" onClick={onRetry}>
        Try again
      </Button>
    </div>
  );
}

/** The course cards and the add-course card: a column beside the timeline, or a full grid. */
function CoursesPanel({ state, onRetry, onCreate, wide = false }: PanelProps & { wide?: boolean }) {
  switch (state.kind) {
    case "loading":
      return (
        <div className="flex flex-col gap-4">
          <p role="status" className="sr-only">
            Loading your courses…
          </p>
          <div className="h-48 rounded-lg bg-line motion-safe:animate-pulse" />
          <div className="h-48 rounded-lg bg-line motion-safe:animate-pulse" />
        </div>
      );
    case "error":
      return <LoadError message={state.message} onRetry={onRetry} />;
    case "ready": {
      const columns = wide ? "lg:grid-cols-3" : state.courses.length > 0 ? "xl:grid-cols-1" : "";
      return (
        <section aria-labelledby="courses-heading" className="flex flex-col gap-3">
          <h2 id="courses-heading" className="text-headline">
            Your courses
          </h2>
          <div className={`grid gap-4 sm:grid-cols-2 ${columns}`}>
            {state.courses.map((course) => (
              <CourseCard key={course.id} course={course} now={state.now} />
            ))}
            <div className="flex flex-col justify-center gap-2 rounded-lg border border-dashed border-field p-4">
              {state.courses.length === 0 && (
                <p className="text-body text-muted">
                  You have no courses yet. Add one, then upload an assignment PDF into it.
                </p>
              )}
              <NewCourseForm onCreate={onCreate} />
            </div>
          </div>
        </section>
      );
    }
  }
}
