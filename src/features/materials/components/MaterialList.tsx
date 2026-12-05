import Link from "next/link";

import type { MaterialListItem } from "@/lib/api-types";
import { MaterialStatus, materialSetupRoute } from "@/lib/constants";

import { pageRange } from "../materials";
import { MaterialBadge } from "./MaterialBadge";

const LINK =
  "font-medium text-foreground underline underline-offset-4 hover:text-brand-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus";

function details(material: MaterialListItem): string {
  const pages = pageRange({ page_start: 1, page_end: material.pages_total }) ?? "";
  if (material.status !== MaterialStatus.READY) return pages;
  const topics = `${material.topic_count} ${material.topic_count === 1 ? "topic" : "topics"}`;
  return `${topics} · ${pages}`;
}

/** The course's materials, newest first, each linking to its review page. */
export function MaterialList({ materials }: { materials: MaterialListItem[] }) {
  if (materials.length === 0) {
    return <p className="text-callout text-muted">No materials yet. Upload a lecture PDF to start.</p>;
  }
  return (
    <ul className="flex flex-col divide-y divide-line rounded-xl border border-line bg-surface">
      {materials.map((material) => (
        <li key={material.id} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 px-4 py-3">
          <div className="flex min-w-0 flex-col gap-0.5">
            <Link href={materialSetupRoute(material.id)} className={`${LINK} text-callout`}>
              {material.title}
            </Link>
            <p className="text-footnote text-muted">{details(material)}</p>
          </div>
          <MaterialBadge material={material} />
        </li>
      ))}
    </ul>
  );
}
