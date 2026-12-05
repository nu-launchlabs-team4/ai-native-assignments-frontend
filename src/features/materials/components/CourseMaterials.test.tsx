import { act, fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { ApiError } from "@/lib/api";

import { READY_MATERIAL, listItem } from "../testing";
import { CourseMaterials } from "./CourseMaterials";

const push = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ push }) }));

function choosePdf() {
  const input = screen.getByLabelText("Choose a PDF or drag it here");
  fireEvent.change(input, { target: { files: [new File(["%PDF-1.7"], "Lecture 4.pdf", { type: "application/pdf" })] } });
}

describe("CourseMaterials", () => {
  it("lists each material with where it is, linking to its page", () => {
    render(
      <CourseMaterials
        courseId="c1"
        client={{ upload: vi.fn() }}
        materials={[
          listItem({ id: "m1", title: "Lecture 4", published_at: "2026-12-04T16:00:00Z" }),
          listItem({ id: "m2", title: "Lecture 5", status: "processing", topic_count: 0 }),
          listItem({ id: "m3", title: "Lecture 6", status: "failed" }),
        ]}
      />,
    );

    expect(screen.getByRole("link", { name: "Lecture 4" }).getAttribute("href")).toBe("/professor/materials/m1");
    expect(screen.getByText("2 topics · Pages 1–12")).toBeDefined();
    expect(screen.getByText("Published")).toBeDefined();
    expect(screen.getByText("Reading")).toBeDefined();
    expect(screen.getByText("Reading failed")).toBeDefined();
  });

  it("says when there are no materials yet", () => {
    render(<CourseMaterials courseId="c1" client={{ upload: vi.fn() }} materials={[]} />);

    expect(screen.getByText("No materials yet. Upload a lecture PDF to start.")).toBeDefined();
    expect(screen.getByText(/Export PowerPoint or Keynote slides to PDF first/)).toBeDefined();
  });

  it("uploads a lecture PDF and opens its page to watch the reading", async () => {
    const upload = vi.fn().mockResolvedValue(READY_MATERIAL);
    render(<CourseMaterials courseId="c1" client={{ upload }} materials={[]} />);

    choosePdf();
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Turn into topics" }));
    });

    expect(upload).toHaveBeenCalledWith("c1", expect.any(File));
    expect(push).toHaveBeenCalledWith("/professor/materials/m1");
  });

  it("shows why an upload was refused", async () => {
    const upload = vi
      .fn()
      .mockRejectedValue(new ApiError("This PDF has no selectable text (it may be a scan).", 422, "unprocessable", null));
    render(<CourseMaterials courseId="c1" client={{ upload }} materials={[]} />);

    choosePdf();
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Turn into topics" }));
    });

    expect(screen.getByRole("alert").textContent).toContain("This PDF has no selectable text");
  });
});
