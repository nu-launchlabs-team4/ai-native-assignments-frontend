"use client";

import { useRouter } from "next/navigation";

import { PdfUpload } from "@/features/assignment-setup/components/PdfUpload";
import type { MaterialListItem } from "@/lib/api-types";
import { MATERIAL_MAX_PAGES, MAX_PDF_MB, materialSetupRoute } from "@/lib/constants";

import type { MaterialsClient } from "../materials-client";
import { MaterialList } from "./MaterialList";

interface CourseMaterialsProps {
  courseId: string;
  materials: MaterialListItem[];
  client: Pick<MaterialsClient, "upload">;
}

/** One course's materials: upload a lecture PDF to read into topics, and the ones already there. */
export function CourseMaterials({ courseId, materials, client }: CourseMaterialsProps) {
  const router = useRouter();

  async function upload(file: File) {
    const material = await client.upload(courseId, file);
    // The material page shows the reading as it goes, then the topics to review.
    router.push(materialSetupRoute(material.id));
  }

  return (
    <div className="flex flex-col gap-10">
      <section aria-labelledby="upload-heading" className="flex flex-col gap-3">
        <h2 id="upload-heading" className="text-title">
          Add a lecture
        </h2>
        <p className="text-callout text-muted">
          We read it into topics with practice questions. You review and edit everything, then publish it for
          the students in this course.
        </p>
        <PdfUpload
          onUpload={upload}
          submitLabel="Turn into topics"
          pendingLabel="Uploading…"
          pendingStatus="Uploading and checking your PDF."
          hint={`Lecture slides or notes as a PDF, up to ${MAX_PDF_MB} MB and ${MATERIAL_MAX_PAGES} pages. Export PowerPoint or Keynote slides to PDF first.`}
        />
      </section>

      <section aria-labelledby="materials-heading" className="flex flex-col gap-3">
        <h2 id="materials-heading" className="text-title">
          Materials
        </h2>
        <MaterialList materials={materials} />
      </section>
    </div>
  );
}
