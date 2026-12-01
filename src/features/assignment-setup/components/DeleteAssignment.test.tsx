import { act, fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { ApiError } from "@/lib/api";
import { ROUTES } from "@/lib/constants";

import type { AssignmentClient } from "../assignment-client";
import { DeleteAssignment, whatIsDeleted } from "./DeleteAssignment";

const push = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ push }) }));

const TITLE = "HW 3: Finding Duplicates";

function fakeClient(students = 3): AssignmentClient {
  return {
    save: vi.fn(),
    publish: vi.fn(),
    listCourseAssignments: vi.fn(),
    countStudentsWithWork: vi.fn().mockResolvedValue(students),
    remove: vi.fn().mockResolvedValue(undefined),
  };
}

async function openConfirm(client: AssignmentClient) {
  render(<DeleteAssignment client={client} assignmentId="a-1" title={TITLE} />);
  await act(async () => {
    fireEvent.click(screen.getByRole("button", { name: "Delete assignment…" }));
  });
}

function typeTitle(value: string) {
  fireEvent.change(screen.getByLabelText(`Type the title to confirm: ${TITLE}`), { target: { value } });
}

beforeEach(() => push.mockReset());

describe("DeleteAssignment", () => {
  it("says how many students' work goes with it, and needs the title before it deletes", async () => {
    const client = fakeClient(3);
    await openConfirm(client);

    expect(client.countStudentsWithWork).toHaveBeenCalledWith("a-1");
    expect(screen.getByText(`Delete “${TITLE}”? You can't undo this.`)).toBeDefined();
    expect(screen.getByText("This also deletes the work of 3 students: their answers, tutor chats and trails.")).toBeDefined();
    const confirm = screen.getByRole<HTMLButtonElement>("button", { name: "Delete assignment" });
    expect(confirm.disabled).toBe(true);

    typeTitle("HW 3");
    expect(confirm.disabled).toBe(true);
    typeTitle(`  ${TITLE} `);
    expect(confirm.disabled).toBe(false);

    await act(async () => {
      fireEvent.click(confirm);
    });
    expect(client.remove).toHaveBeenCalledWith("a-1");
    expect(push).toHaveBeenCalledWith(ROUTES.PROFESSOR);
  });

  it("goes back without deleting on Cancel, and forgets what was typed", async () => {
    const client = fakeClient();
    await openConfirm(client);
    typeTitle(TITLE);

    fireEvent.click(screen.getByRole("button", { name: "Cancel" }));

    expect(client.remove).not.toHaveBeenCalled();
    expect(screen.queryByLabelText(`Type the title to confirm: ${TITLE}`)).toBeNull();
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Delete assignment…" }));
    });
    expect(screen.getByLabelText(`Type the title to confirm: ${TITLE}`)).toHaveProperty("value", "");
  });

  it("keeps the confirm open with the error when deleting fails", async () => {
    const client = fakeClient();
    vi.mocked(client.remove).mockRejectedValueOnce(new ApiError("Assignment not found", 404, "not_found", null));
    await openConfirm(client);
    typeTitle(TITLE);

    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Delete assignment" }));
    });

    expect(screen.getByRole("alert").textContent).toBe("Assignment not found");
    expect(screen.getByRole("button", { name: "Delete assignment" })).toBeDefined();
    expect(push).not.toHaveBeenCalled();
  });

  it("can't start while the page is saving", () => {
    render(<DeleteAssignment client={fakeClient()} assignmentId="a-1" title={TITLE} disabled />);

    expect(screen.getByRole<HTMLButtonElement>("button", { name: "Delete assignment…" }).disabled).toBe(true);
  });
});

describe("whatIsDeleted", () => {
  it("names the students' work, or says there is none", () => {
    expect(whatIsDeleted(0)).toBe("No students have started it, so only the assignment and its questions are deleted.");
    expect(whatIsDeleted(1)).toBe("This also deletes the work of 1 student: their answers, tutor chats and trails.");
  });
});
