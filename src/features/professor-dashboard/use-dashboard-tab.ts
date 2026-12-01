import { useSearchParams } from "next/navigation";

import type { Tab } from "@/components/ui/TabBar";
import { DASHBOARD_TAB_PARAM, DashboardTab } from "@/lib/constants";

export const DASHBOARD_TABS: readonly Tab<DashboardTab>[] = [
  { value: DashboardTab.OVERVIEW, label: "Overview" },
  { value: DashboardTab.ASSIGNMENTS, label: "Assignments" },
  { value: DashboardTab.COURSES, label: "Courses" },
  { value: DashboardTab.ATTENTION, label: "Needs attention" },
];

function parseTab(value: string | null): DashboardTab {
  return DASHBOARD_TABS.find((tab) => tab.value === value)?.value ?? DashboardTab.OVERVIEW;
}

/**
 * The open dashboard tab, kept in `?tab=` so a reload or a shared link opens the same one. The
 * sidebar links to each tab the same way (see `professorDashboardRoute`).
 */
export function useDashboardTab(): [DashboardTab, (tab: DashboardTab) => void] {
  const params = useSearchParams();

  function select(tab: DashboardTab) {
    const next = new URLSearchParams(params);
    if (tab === DashboardTab.OVERVIEW) next.delete(DASHBOARD_TAB_PARAM);
    else next.set(DASHBOARD_TAB_PARAM, tab);
    const query = next.toString();
    // Replace, not push: switching tabs shouldn't fill the Back button's history.
    window.history.replaceState(null, "", query ? `?${query}` : window.location.pathname);
  }

  return [parseTab(params.get(DASHBOARD_TAB_PARAM)), select];
}
