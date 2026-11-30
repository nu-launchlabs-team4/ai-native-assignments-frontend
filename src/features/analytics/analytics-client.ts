import { apiFetch } from "@/lib/api";
import { API_PATHS } from "@/lib/constants";

import type { AttentionOut } from "./types";

/**
 * The professor's analytics calls (backend #87). Until the backend has them, they return 404,
 * and the screens leave the analytics out rather than show made-up numbers for a real course.
 */
export const analyticsClient = {
  attention: (): Promise<AttentionOut> => apiFetch<AttentionOut>(API_PATHS.PROFESSOR_ATTENTION),
};
