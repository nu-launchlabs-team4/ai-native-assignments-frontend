import { apiFetch } from "@/lib/api";
import { API_PATHS } from "@/lib/constants";

import { getMockInsights, getMockOverview } from "./mock-analytics";
import type { AssignmentOverview, AttentionOut, ClassInsights } from "./types";

/**
 * The professor's analytics calls (backend #87). The sample assignment's numbers stay in the
 * browser, like the other review screens; every real id uses the backend.
 */
export const analyticsClient = {
  attention: (): Promise<AttentionOut> => apiFetch<AttentionOut>(API_PATHS.PROFESSOR_ATTENTION),
  overview: (assignmentId: string): Promise<AssignmentOverview> => {
    const sample = getMockOverview(assignmentId);
    return sample
      ? Promise.resolve(sample)
      : apiFetch<AssignmentOverview>(`${API_PATHS.ASSIGNMENTS}/${encodeURIComponent(assignmentId)}${API_PATHS.OVERVIEW}`);
  },
  /** A course's insights, or one assignment's. */
  insights: (scope: ClassInsights["scope"], id: string): Promise<ClassInsights> => {
    const sample = getMockInsights(scope, id);
    const base = scope === "course" ? API_PATHS.COURSES : API_PATHS.ASSIGNMENTS;
    return sample ? Promise.resolve(sample) : apiFetch<ClassInsights>(`${base}/${encodeURIComponent(id)}${API_PATHS.INSIGHTS}`);
  },
};
