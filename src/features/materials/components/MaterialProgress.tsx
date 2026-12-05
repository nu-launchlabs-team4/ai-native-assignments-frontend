import type { MaterialOut } from "@/lib/api-types";

import { progressText } from "../materials";

interface MaterialProgressProps {
  material: Pick<MaterialOut, "pages_done" | "pages_total">;
  /** Set when the last check on the reading failed; the page keeps checking. */
  checkFailed?: boolean;
}

/** The PDF being read into topics: a progress bar, and which pages are being read now. */
export function MaterialProgress({ material, checkFailed = false }: MaterialProgressProps) {
  return (
    <section aria-labelledby="progress-heading" className="flex flex-col gap-3 rounded-xl border border-line bg-surface p-5">
      <h2 id="progress-heading" className="text-title">
        Reading your PDF
      </h2>
      <progress
        aria-labelledby="progress-heading"
        value={material.pages_done}
        max={Math.max(material.pages_total, 1)}
        className="h-2 w-full overflow-hidden rounded-full accent-brand [&::-moz-progress-bar]:bg-brand [&::-webkit-progress-bar]:bg-fill [&::-webkit-progress-value]:bg-brand"
      />
      <p role="status" className="text-callout">
        {progressText(material)}
      </p>
      <p className="text-footnote text-muted">
        {checkFailed
          ? "Couldn't check on the reading just now. Trying again…"
          : "Each topic gets practice questions too. You can leave this page: the reading goes on, and the topics will be here to review."}
      </p>
    </section>
  );
}
