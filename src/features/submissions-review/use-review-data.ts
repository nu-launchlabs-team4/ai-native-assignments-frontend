"use client";

import { useCallback, useEffect, useState } from "react";

import { ApiError } from "@/lib/api";

export type ReviewData<T> =
  | { kind: "loading" }
  | { kind: "ready"; data: T }
  | { kind: "not-found" }
  | { kind: "error"; message: string };

/**
 * Loads one review screen's data in the browser, where the session cookie is. A 404 (not the
 * professor's) or 422 (not a valid id) is "not found"; anything else can be tried again.
 */
export function useReviewData<T>(load: () => Promise<T>, fallbackError: string) {
  const [state, setState] = useState<ReviewData<T>>({ kind: "loading" });

  const fetchState = useCallback(async (): Promise<ReviewData<T>> => {
    try {
      return { kind: "ready", data: await load() };
    } catch (caught) {
      if (caught instanceof ApiError && (caught.status === 404 || caught.status === 422)) {
        return { kind: "not-found" };
      }
      return { kind: "error", message: caught instanceof ApiError ? caught.message : fallbackError };
    }
  }, [load, fallbackError]);

  useEffect(() => {
    let cancelled = false;
    fetchState().then((next) => {
      if (!cancelled) setState(next);
    });
    return () => {
      cancelled = true;
    };
  }, [fetchState]);

  const reload = useCallback(async () => {
    setState({ kind: "loading" });
    setState(await fetchState());
  }, [fetchState]);

  /** Show newer data without loading again, such as a summary just written. */
  const replace = useCallback((data: T) => setState({ kind: "ready", data }), []);

  return { state, reload, replace };
}
