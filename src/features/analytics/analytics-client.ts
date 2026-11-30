import { apiFetch } from "@/lib/api";
import { API_PATHS } from "@/lib/constants";

import { getMockOverview } from "./mock-analytics";
import type { AssignmentOverview, AttentionOut } from "./types";

/**
 * The professor's analytics calls (backend #87). Until the backend has them, they return 404,
 * and the screens leave the analytics out rather than show made-up numbers for a real course.
 * The sample assignment's numbers stay in the browser, like the other review screens.
 */
export const analyticsClient = {
  attention: (): Promise<AttentionOut> => apiFetch<AttentionOut>(API_PATHS.PROFESSOR_ATTENTION),
  overview: (assignmentId: string): Promise<AssignmentOverview> => {
    const sample = getMockOverview(assignmentId);
    return sample
      ? Promise.resolve(sample)
      : apiFetch<AssignmentOverview>(`${API_PATHS.ASSIGNMENTS}/${encodeURIComponent(assignmentId)}${API_PATHS.OVERVIEW}`);
  },
};
