import type { ReactNode } from "react";

import { AppearanceControl } from "@/components/AppearanceControl";

interface ShellPageProps {
  title: string;
  description?: ReactNode;
  children: ReactNode;
  /** The light and dark switch at the top right, as on every other screen. Off where the page
   * already offers it, such as Profile's Appearance setting. */
  appearance?: boolean;
  /** A dashboard-wide column instead of a comfortable reading width. */
  wide?: boolean;
}

/** The content column of a page inside the app shell: title, one line about it, then the page. */
export function ShellPage({ title, description, children, appearance = true, wide = false }: ShellPageProps) {
  return (
    <main
      className={`mx-auto flex w-full flex-1 flex-col gap-6 px-4 py-8 sm:px-8 sm:py-12 ${wide ? "max-w-7xl" : "max-w-3xl"}`}
    >
      <div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-3">
        <div className="flex min-w-0 flex-1 flex-col gap-2">
          <h1 className="text-large-title">{title}</h1>
          {description && <p className="text-body text-muted">{description}</p>}
        </div>
        {appearance && <AppearanceControl />}
      </div>
      {children}
    </main>
  );
}
