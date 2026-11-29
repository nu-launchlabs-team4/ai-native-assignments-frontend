import { afterEach, describe, expect, it, vi } from "vitest";

import { apiFetch } from "@/lib/api";

import { MOCK_COURSE_ID, MOCK_DRAFT } from "./mock-draft";
import { uploadPdf } from "./upload-pdf";

vi.mock("@/lib/api", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/api")>()),
  apiFetch: vi.fn().mockResolvedValue({ id: "a-new" }),
}));

const PDF = new File(["%PDF"], "hw3.pdf", { type: "application/pdf" });

describe("uploadPdf", () => {
  afterEach(() => vi.mocked(apiFetch).mockClear());

  it("sends a real course's PDF to POST /assignments/pdf as a form", async () => {
    const draft = await uploadPdf("course-9", PDF);

    const [path, init] = vi.mocked(apiFetch).mock.calls[0];
    expect(path).toBe("/assignments/pdf");
    expect(init?.method).toBe("POST");
    const form = init?.body as FormData;
    expect(form.get("course_id")).toBe("course-9");
    expect(form.get("file")).toBe(PDF);
    expect(draft).toEqual({ id: "a-new" });
  });

  it("keeps the sample course in the browser", async () => {
    vi.useFakeTimers();
    const pending = uploadPdf(MOCK_COURSE_ID, PDF);
    await vi.runAllTimersAsync();

    expect(await pending).toEqual({ ...MOCK_DRAFT, course_id: MOCK_COURSE_ID, source_pdf: "hw3.pdf" });
    expect(apiFetch).not.toHaveBeenCalled();
    vi.useRealTimers();
  });
});
