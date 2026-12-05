import { ApiError, apiFetch } from "@/lib/api";
import type { CourseOut, MaterialListItem, MaterialOut, MaterialUpdate, PdfLinkOut } from "@/lib/api-types";
import { API_PATHS } from "@/lib/constants";

const COURSE_NOT_FOUND = "Course not found";

const materialPath = (materialId: string) => `${API_PATHS.MATERIALS}/${encodeURIComponent(materialId)}`;
const courseMaterialsPath = (courseId: string) => `${API_PATHS.COURSES}/${encodeURIComponent(courseId)}/materials`;

/** The course-materials calls. The backend checks who may make each one. */
export const materialsClient = {
  /** One of the professor's courses. A course that isn't theirs is a 404, like the backend's. */
  async course(courseId: string): Promise<CourseOut> {
    const course = (await apiFetch<CourseOut[]>(API_PATHS.COURSES)).find((item) => item.id === courseId);
    if (!course) throw new ApiError(COURSE_NOT_FOUND, 404, "not_found", null);
    return course;
  },

  /** A course's materials, newest first: every one for its professor, the published ones for a student. */
  list: (courseId: string) => apiFetch<MaterialListItem[]>(courseMaterialsPath(courseId)),

  /** Store a lecture PDF as a new draft. The backend reads it into topics in the background. */
  upload(courseId: string, file: File): Promise<MaterialOut> {
    const form = new FormData();
    form.append("file", file);
    return apiFetch<MaterialOut>(courseMaterialsPath(courseId), { method: "POST", body: form });
  },

  get: (materialId: string) => apiFetch<MaterialOut>(materialPath(materialId)),

  /** Save the title and every topic. The topics replace the old list, in this order. */
  save: (materialId: string, body: MaterialUpdate) =>
    apiFetch<MaterialOut>(materialPath(materialId), { method: "PATCH", body }),

  publish: (materialId: string) => apiFetch<MaterialOut>(`${materialPath(materialId)}/publish`, { method: "POST" }),

  /** Read the PDF again after reading it failed. */
  retry: (materialId: string) => apiFetch<MaterialOut>(`${materialPath(materialId)}/retry`, { method: "POST" }),

  /** Delete the material, its topics and the students' questions about it. Can't be undone. */
  remove: (materialId: string) => apiFetch<void>(materialPath(materialId), { method: "DELETE" }),

  /** A link that opens the original PDF for a few minutes. */
  async pdfLink(materialId: string): Promise<string> {
    return (await apiFetch<PdfLinkOut>(`${materialPath(materialId)}/pdf-link`)).url;
  },
};

export type MaterialsClient = typeof materialsClient;
