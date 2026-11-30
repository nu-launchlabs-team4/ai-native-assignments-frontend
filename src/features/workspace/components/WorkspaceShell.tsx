"use client";

import { type CSSProperties, type ReactNode, type Ref, useImperativeHandle, useState } from "react";

interface WorkspaceShellProps {
  header: ReactNode;
  notice?: ReactNode;
  instructions: ReactNode;
  editor: ReactNode;
  aiPanel: ReactNode;
  statusBar: ReactNode;
  /** Let the student hide the side panels on wide screens. Off for the loading skeleton. */
  collapsible?: boolean;
  /** The side panels' names, for their hide and show buttons. */
  instructionsLabel?: string;
  aiLabel?: string;
  /** Lets the workspace show a hidden panel, such as the Assignment panel for Submit attempt. */
  ref?: Ref<WorkspaceShellHandle>;
}

type Side = "instructions" | "ai";

export interface WorkspaceShellHandle {
  /** Shows a side panel if the student hid it. */
  showPanel: (side: Side) => void;
}
type OpenPanels = Record<Side, boolean>;

/** Where the open or hidden panels are remembered, per browser. */
export const PANELS_STORAGE_KEY = "workspace-panels";
const ALL_OPEN: OpenPanels = { instructions: true, ai: true };
const WIDTHS: Record<Side, string> = { instructions: "20rem", ai: "22rem" };
const RAIL_WIDTH = "2.75rem";

function readOpenPanels(): OpenPanels {
  try {
    const saved = JSON.parse(window.localStorage.getItem(PANELS_STORAGE_KEY) ?? "null") as Partial<OpenPanels> | null;
    return { instructions: saved?.instructions !== false, ai: saved?.ai !== false };
  } catch {
    // No storage (a private window, blocked site data): every panel starts open.
    return ALL_OPEN;
  }
}

function saveOpenPanels(open: OpenPanels): void {
  try {
    window.localStorage.setItem(PANELS_STORAGE_KEY, JSON.stringify(open));
  } catch {
    // Not remembered this time; the panels still work.
  }
}

/**
 * Full-screen, IDE-style frame: a top bar, an optional notice,
 * then instructions | editor | AI tutor, and a status bar.
 * On wide screens either side panel can be hidden to give the question room; it then
 * becomes a slim strip that shows it again. On narrow screens the panes stack and scroll.
 */
export function WorkspaceShell({
  header,
  notice,
  instructions,
  editor,
  aiPanel,
  statusBar,
  collapsible = false,
  instructionsLabel = "Assignment",
  aiLabel = "AI tutor",
  ref,
}: WorkspaceShellProps) {
  // The workspace only renders in the browser (its data loads there), so storage is readable.
  const [open, setOpen] = useState<OpenPanels>(() => (collapsible ? readOpenPanels() : ALL_OPEN));

  function setPanel(side: Side, isOpen: (current: boolean) => boolean) {
    setOpen((current) => {
      const next = { ...current, [side]: isOpen(current[side]) };
      saveOpenPanels(next);
      return next;
    });
  }

  const toggle = (side: Side) => setPanel(side, (current) => !current);
  useImperativeHandle(ref, () => ({ showPanel: (side) => setPanel(side, () => true) }));

  const columns = {
    "--workspace-left": open.instructions ? WIDTHS.instructions : RAIL_WIDTH,
    "--workspace-right": open.ai ? WIDTHS.ai : RAIL_WIDTH,
  } as CSSProperties;

  return (
    <div className="flex h-dvh flex-col bg-surface text-foreground">
      <header className="flex min-h-12 shrink-0 flex-wrap items-center gap-x-6 gap-y-2 border-b border-line bg-surface-muted px-3 py-2">
        {header}
      </header>

      {notice}

      <main
        style={columns}
        className="grid min-h-0 flex-1 auto-rows-max grid-cols-1 divide-y divide-line overflow-y-auto lg:grid-cols-[var(--workspace-left)_minmax(0,1fr)_var(--workspace-right)] lg:grid-rows-[minmax(0,1fr)] lg:divide-x lg:divide-y-0 lg:overflow-hidden"
      >
        <SidePanel side="instructions" label={instructionsLabel} open={open.instructions} collapsible={collapsible} onToggle={toggle}>
          {instructions}
        </SidePanel>
        {editor}
        <SidePanel side="ai" label={aiLabel} open={open.ai} collapsible={collapsible} onToggle={toggle}>
          {aiPanel}
        </SidePanel>
      </main>

      <footer className="flex h-6 shrink-0 items-center border-t border-line bg-surface-muted px-3 text-xs text-muted">
        {statusBar}
      </footer>
    </div>
  );
}

interface SidePanelProps {
  side: Side;
  label: string;
  open: boolean;
  collapsible: boolean;
  onToggle: (side: Side) => void;
  children: ReactNode;
}

const ICON_BUTTON =
  "flex items-center justify-center rounded text-muted hover:bg-fill hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus";

/** One side panel, with its hide button, or the slim strip that shows it again. */
function SidePanel({ side, label, open, collapsible, onToggle, children }: SidePanelProps) {
  if (!collapsible) return <>{children}</>;
  const contentId = `workspace-${side}-panel`;
  // The left panel hides towards the left edge, the right one towards the right.
  const hideArrow = side === "instructions" ? "left" : "right";

  return (
    <div className="relative flex min-h-0 flex-col">
      {/* Hidden only on wide screens; narrow screens always stack every pane. */}
      <div id={contentId} className={`grid min-h-0 flex-1 grid-rows-[minmax(0,1fr)] ${open ? "" : "lg:hidden"}`}>
        {children}
      </div>
      {open ? (
        <button
          type="button"
          aria-label={`Hide ${label} panel`}
          aria-expanded="true"
          aria-controls={contentId}
          onClick={() => onToggle(side)}
          className={`absolute top-1 right-1.5 hidden size-6 lg:flex ${ICON_BUTTON}`}
        >
          <Chevron direction={hideArrow} />
        </button>
      ) : (
        <button
          type="button"
          aria-label={`Show ${label} panel`}
          aria-expanded="false"
          aria-controls={contentId}
          onClick={() => onToggle(side)}
          className={`hidden h-full w-full flex-col items-center gap-3 bg-surface-muted pt-2 lg:flex ${ICON_BUTTON} rounded-none`}
        >
          <Chevron direction={hideArrow === "left" ? "right" : "left"} />
          <span className="text-xs font-semibold tracking-wider uppercase [writing-mode:vertical-rl]">{label}</span>
        </button>
      )}
    </div>
  );
}

function Chevron({ direction }: { direction: "left" | "right" }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 16 16"
      className="size-4"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d={direction === "left" ? "M10 3.5 5.5 8l4.5 4.5" : "M6 3.5 10.5 8 6 12.5"} />
    </svg>
  );
}
