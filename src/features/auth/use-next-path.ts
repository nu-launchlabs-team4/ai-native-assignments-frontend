import { useSearchParam } from "@/lib/use-search-param";

import { safeNextPath } from "./next-path";

/** The safe `?next=` page to return to after logging in, or null. */
export function useNextPath(): string | null {
  return safeNextPath(useSearchParam("next"));
}
