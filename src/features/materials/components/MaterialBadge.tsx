import type { MaterialListItem } from "@/lib/api-types";

import { type MaterialBadge as Badge, materialBadge } from "../materials";

const TONE: Record<Badge, string> = {
  Reading: "text-muted",
  "Reading failed": "text-warning",
  Draft: "text-foreground",
  Published: "text-success",
};

/** Where a material is, as a small label: Reading, Reading failed, Draft or Published. */
export function MaterialBadge({ material }: { material: Pick<MaterialListItem, "status" | "published_at"> }) {
  const badge = materialBadge(material);
  return (
    <span className={`inline-flex shrink-0 rounded-full bg-fill px-2 py-0.5 text-caption font-semibold ${TONE[badge]}`}>
      {badge}
    </span>
  );
}
