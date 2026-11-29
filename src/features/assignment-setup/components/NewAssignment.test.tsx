import { act, fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { MOCK_COURSE_ID, MOCK_DRAFT } from "../mock-draft";
import { uploadPdf } from "../upload-pdf";
import { NewAssignment } from "./NewAssignment";

const { replace } = vi.hoisted(() => ({ replace: vi.fn() }));

// The sidebar menu button in the top bar reads the route.
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), replace, refresh: vi.fn() }),
  usePathname: () => "/professor/assignments/new",
}));

vi.mock("../upload-pdf", () => ({
  uploadPdf: vi.fn(async (courseId: string, file: File) => ({ ...MOCK_DRAFT, course_id: courseId, source_pdf: file.name })),
}));

describe("NewAssignment", () => {
  beforeEach(() => {
    replace.mockClear();
    vi.mocked(uploadPdf).mockClear();
  });

  function choosePdf() {
    fireEvent.change(screen.getByLabelText("Choose a PDF or drag it here"), {
      target: { files: [new File(["%PDF"], "week-3.pdf", { type: "application/pdf" })] },
    });
  }

  it("runs the demo parse for the sample course and shows the draft here", async () => {
    render(<NewAssignment courseId={MOCK_COURSE_ID} />);
    expect(screen.getByRole("heading", { level: 1, name: "Upload your assignment PDF" })).toBeDefined();

    choosePdf();
    await act(async () => fireEvent.click(screen.getByRole("button", { name: "Turn into questions" })));

    expect(screen.getByRole("heading", { level: 1, name: MOCK_DRAFT.title })).toBeDefined();
    expect(screen.getByText("From week-3.pdf")).toBeDefined();
    expect(replace).not.toHaveBeenCalled();
  });

  it("reads a real course's PDF into a draft on the backend, then opens it", async () => {
    vi.mocked(uploadPdf).mockResolvedValueOnce({ ...MOCK_DRAFT, id: "a-new", course_id: "course-9" });
    render(<NewAssignment courseId="course-9" />);

    choosePdf();
    await act(async () => fireEvent.click(screen.getByRole("button", { name: "Turn into questions" })));

    expect(uploadPdf).toHaveBeenCalledWith("course-9", expect.any(File));
    expect(replace).toHaveBeenCalledWith("/professor/assignments/a-new");
  });

  it("shows why the PDF couldn't be read and lets the professor try again", async () => {
    const { ApiError } = await import("@/lib/api");
    vi.mocked(uploadPdf).mockRejectedValueOnce(
      new ApiError("This PDF is password-protected. Remove the password first", 422, "validation_error", null),
    );
    render(<NewAssignment courseId="course-9" />);

    choosePdf();
    await act(async () => fireEvent.click(screen.getByRole("button", { name: "Turn into questions" })));

    expect(screen.getByRole("alert").textContent).toContain("This PDF is password-protected");
    expect(replace).not.toHaveBeenCalled();
    expect(screen.getByRole("button", { name: "Turn into questions" })).toBeDefined();
  });
});
