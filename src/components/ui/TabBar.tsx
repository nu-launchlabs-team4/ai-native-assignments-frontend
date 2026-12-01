"use client";

import type { KeyboardEvent } from "react";

export interface Tab<T extends string> {
  value: T;
  label: string;
}

interface TabBarProps<T extends string> {
  /** What the tabs switch between. Becomes the tab list's accessible name. */
  label: string;
  tabs: readonly Tab<T>[];
  value: T;
  onChange: (value: T) => void;
  /** The id of the panel the tabs control. Each tab's id is `tabId(panelId, value)`. */
  panelId: string;
}

/** The id of one tab, for the panel's `aria-labelledby`. */
export function tabId(panelId: string, value: string): string {
  return `${panelId}-tab-${value}`;
}

/**
 * Tabs that switch the view below them, with a red bar under the current one. One tab is in the
 * Tab order; the arrow keys, Home and End move between tabs and open them.
 */
export function TabBar<T extends string>({ label, tabs, value, onChange, panelId }: TabBarProps<T>) {
  function move(event: KeyboardEvent<HTMLDivElement>) {
    const current = tabs.findIndex((tab) => tab.value === value);
    const last = tabs.length - 1;
    const next = {
      ArrowRight: current === last ? 0 : current + 1,
      ArrowLeft: current === 0 ? last : current - 1,
      Home: 0,
      End: last,
    }[event.key];
    if (next === undefined) return;
    event.preventDefault();
    onChange(tabs[next].value);
    document.getElementById(tabId(panelId, tabs[next].value))?.focus();
  }

  return (
    <div role="tablist" aria-label={label} onKeyDown={move} className="flex gap-1 overflow-x-auto border-b border-line">
      {tabs.map((tab) => {
        const selected = tab.value === value;
        return (
          <button
            key={tab.value}
            type="button"
            role="tab"
            id={tabId(panelId, tab.value)}
            aria-selected={selected}
            aria-controls={panelId}
            tabIndex={selected ? 0 : -1}
            onClick={() => onChange(tab.value)}
            className={
              "-mb-px shrink-0 whitespace-nowrap border-b-2 px-3 py-2 text-callout transition " +
              "focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-focus " +
              "active:opacity-70 motion-reduce:transition-none pointer-coarse:min-h-11 " +
              (selected
                ? "border-brand font-semibold text-foreground"
                : "border-transparent text-muted hover:border-line hover:text-foreground")
            }
          >
            {tab.label}
          </button>
        );
      })}
    </div>
  );
}
