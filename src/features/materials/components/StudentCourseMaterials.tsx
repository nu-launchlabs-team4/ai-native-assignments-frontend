import Link from "next/link";

import type { MaterialListItem } from "@/lib/api-types";
import { studentMaterialRoute } from "@/lib/constants";

import { pageRange } from "../materials";

const LINK =
  "font-medium text-foreground underline underline-offset-4 hover:text-brand-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus";

/** A course's published materials for a student, newest first, each opening the reader. */
export function StudentCourseMaterials({ materials }: { materials: MaterialListItem[] }) {
  if (materials.length === 0) {
    return (
      <p className="text-callout text-muted">
        No materials yet. They show up here when your professor publishes them.
      </p>
    );
  }
  return (
    <ul className="flex flex-col divide-y divide-line rounded-xl border border-line bg-surface">
      {materials.map((material) => (
        <li key={material.id} className="flex flex-col gap-0.5 px-4 py-3">
          <Link href={studentMaterialRoute(material.id)} className={`${LINK} text-callout`}>
            {material.title}
          </Link>
          <p className="text-footnote text-muted">
            {material.topic_count} {material.topic_count === 1 ? "topic" : "topics"} ·{" "}
            {pageRange({ page_start: 1, page_end: material.pages_total })} · Ask the AI tutor about any passage
          </p>
        </li>
      ))}
    </ul>
  );
}
