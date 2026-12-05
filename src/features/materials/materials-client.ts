import { ApiError, apiFetch } from "@/lib/api";
import type {
  CourseOut,
  MaterialChatHistoryOut,
  MaterialChatIn,
  MaterialChatOut,
  MaterialListItem,
  MaterialOut,
  MaterialUpdate,
  PdfLinkOut,
  StudentCourseOut,
} from "@/lib/api-types";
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

/** The student's side: their courses, the published materials, and the tutor beside the reader. */
export const studentMaterialsClient = {
  /** The courses the student is in, each with how many materials are published. */
  courses: () => apiFetch<StudentCourseOut[]>(API_PATHS.STUDENT_COURSES),

  /** One of the student's courses. One they aren't in is a 404, like the backend's. */
  async course(courseId: string): Promise<StudentCourseOut> {
    const course = (await studentMaterialsClient.courses()).find((item) => item.id === courseId);
    if (!course) throw new ApiError(COURSE_NOT_FOUND, 404, "not_found", null);
    return course;
  },

  /** The course's published materials, newest first. */
  list: materialsClient.list,
  get: materialsClient.get,
  pdfLink: materialsClient.pdfLink,

  /** The student's own conversation about the material, oldest first. */
  history: (materialId: string) => apiFetch<MaterialChatHistoryOut>(`${materialPath(materialId)}/chat`),

  /**
   * Ask the tutor about the material, and the passage the student selected, if any.
   * Throws ApiError: 429 at the AI rate limit, 503 when the tutor is unavailable.
   */
  ask: (materialId: string, body: MaterialChatIn) =>
    apiFetch<MaterialChatOut>(`${materialPath(materialId)}/chat`, { method: "POST", body }),
};

export type StudentMaterialsClient = typeof studentMaterialsClient;
