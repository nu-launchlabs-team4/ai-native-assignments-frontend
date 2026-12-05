import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { ApiError } from "@/lib/api";
import type { StudentAssignmentOut } from "@/lib/api-types";
import { Step, SubmissionStatus } from "@/lib/constants";

import { studentMaterialsClient } from "@/features/materials/materials-client";

import { joinCourse, loadStudentAssignments } from "../student-client";
import { StudentHome } from "./StudentHome";

vi.mock("../student-client", () => ({ loadStudentAssignments: vi.fn(), joinCourse: vi.fn() }));
vi.mock("@/features/materials/materials-client", () => ({ studentMaterialsClient: { courses: vi.fn() } }));

const loadMock = vi.mocked(loadStudentAssignments);
const joinMock = vi.mocked(joinCourse);
const coursesMock = vi.mocked(studentMaterialsClient.courses);

const NOT_STARTED: StudentAssignmentOut = {
  id: "a2",
  title: "Week 4: Lists",
  course_id: "c1",
  course_title: "Intro to Programming",
  published_at: "2026-11-25T00:00:00Z",
  submission_id: null,
  status: null,
  current_step: null,
  due_at: null,
  points: null,
};
const IN_PROGRESS: StudentAssignmentOut = {
  ...NOT_STARTED,
  id: "a1",
  title: "Week 3: Counting and loops",
  submission_id: "s1",
  status: SubmissionStatus.IN_PROGRESS,
  current_step: Step.FEEDBACK,
};

beforeEach(() => {
  loadMock.mockReset();
  joinMock.mockReset();
  coursesMock.mockReset().mockResolvedValue([]);
});

async function renderHome() {
  render(<StudentHome />);
  await act(async () => {});
}

function typeCodeAndJoin(code: string) {
  fireEvent.change(screen.getByLabelText("Join a course"), { target: { value: code } });
  fireEvent.click(screen.getByRole("button", { name: "Join" }));
}

describe("StudentHome", () => {
  it("lists the student's courses beside the assignments, for their lecture materials", async () => {
    loadMock.mockResolvedValue([]);
    coursesMock.mockResolvedValue([{ id: "c1", title: "Intro to Programming", material_count: 1 }]);
    await renderHome();

    const courses = screen.getByRole("region", { name: "Your courses" });
    expect(within(courses).getByRole("link", { name: "Intro to Programming" }).getAttribute("href")).toBe("/student/courses/c1");
  });

  it("leaves the courses out when they can't be loaded, and keeps the assignments", async () => {
    loadMock.mockResolvedValue([NOT_STARTED]);
    coursesMock.mockRejectedValue(new Error("offline"));
    await renderHome();

    expect(screen.queryByRole("region", { name: "Your courses" })).toBeNull();
    expect(screen.getByRole("link", { name: "Start: Week 4: Lists" })).toBeDefined();
  });

  it("shows a loading state first", () => {
    loadMock.mockReturnValue(new Promise(() => {}));
    render(<StudentHome />);

    expect(screen.getByText("Loading your assignments…").getAttribute("role")).toBe("status");
  });

  it("puts started work up next, with the rest of what's left below, each linking to the workspace", async () => {
    loadMock.mockResolvedValue([NOT_STARTED, IN_PROGRESS]);
    await renderHome();

    const upNext = screen.getByRole("region", { name: "Up next" });
    expect(upNext.textContent).toContain("Week 3: Counting and loops");
    expect(upNext.textContent).toContain("Step 2 of 5: Feedback");
    expect(within(upNext).getByRole("link", { name: "Continue: Week 3: Counting and loops" }).getAttribute("href")).toBe(
      "/student/assignments/a1",
    );
    const [row] = within(screen.getByRole("list", { name: "Also to do" })).getAllByRole("listitem");
    expect(row.textContent).toContain("Intro to Programming");
    expect(row.textContent).toContain("Not started");
    expect(within(row).getByRole("link", { name: "Week 4: Lists" }).getAttribute("href")).toBe("/student/assignments/a2");
  });

  it("counts what's in progress, not started and submitted", async () => {
    loadMock.mockResolvedValue([NOT_STARTED, IN_PROGRESS, { ...IN_PROGRESS, id: "a3", status: SubmissionStatus.SUBMITTED }]);
    await renderHome();

    const counts = [...document.querySelectorAll("dt")].map((term) => `${term.textContent} ${term.nextElementSibling?.textContent}`);
    expect(counts).toEqual(["In progress 1", "Not started 1", "Submitted 1"]);
  });

  it("invites the student to join a course, with the sample to try meanwhile", async () => {
    loadMock.mockResolvedValue([]);
    await renderHome();

    expect(screen.getByText("No assignments yet")).toBeDefined();
    expect(screen.getAllByRole("link", { name: "Try the sample assignment" })[0].getAttribute("href")).toBe(
      "/student/assignments/sample-1",
    );
  });

  it("joins with the code, then shows the course's assignments", async () => {
    loadMock.mockResolvedValueOnce([]).mockResolvedValueOnce([NOT_STARTED]);
    joinMock.mockResolvedValue({ course_id: "c1", course_title: "Intro to Programming", joined_at: "2026-11-27T00:00:00Z" });
    await renderHome();

    await act(async () => typeCodeAndJoin(" 7k4q-m2xp "));

    expect(joinMock).toHaveBeenCalledWith("7k4q-m2xp");
    expect(coursesMock).toHaveBeenCalledTimes(2); // the new course joins "Your courses" too
    expect(screen.getByText("Joined Intro to Programming. Its assignments are below.")).toBeDefined();
    expect(screen.getByRole("link", { name: "Start: Week 4: Lists" })).toBeDefined();
    expect((screen.getByLabelText("Join a course") as HTMLInputElement).value).toBe("");
  });

  it("shows an unknown code's message under the field", async () => {
    loadMock.mockResolvedValue([]);
    joinMock.mockRejectedValue(
      new ApiError("No course has that code. Check it with your professor.", 404, "not_found", null),
    );
    await renderHome();

    await act(async () => typeCodeAndJoin("ZZZZ-ZZZZ"));

    const field = screen.getByLabelText("Join a course");
    expect(field.getAttribute("aria-invalid")).toBe("true");
    const error = document.getElementById(field.getAttribute("aria-describedby") ?? "");
    expect(error?.textContent).toBe("No course has that code. Check it with your professor.");
  });

  it("asks for a code before sending an empty one", async () => {
    loadMock.mockResolvedValue([]);
    await renderHome();

    await act(async () => typeCodeAndJoin("  "));

    expect(joinMock).not.toHaveBeenCalled();
    expect(screen.getByRole("alert").textContent).toBe("Enter the code from your professor, such as 7K4Q-M2XP.");
  });

  it("offers to try again when the list can't load", async () => {
    loadMock.mockRejectedValueOnce(new ApiError("Can't reach the server.", 0, "network_error", null));
    loadMock.mockResolvedValueOnce([IN_PROGRESS]);
    await renderHome();

    expect(screen.getByRole("alert").textContent).toContain("Can't reach the server.");
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Try again" }));
    });

    expect(screen.getByRole("link", { name: "Continue: Week 3: Counting and loops" })).toBeDefined();
  });

  it("shows each assignment's due date, without the countdown once it's handed in", async () => {
    loadMock.mockResolvedValue([
      { ...NOT_STARTED, due_at: "2099-12-08T19:59:00Z" },
      { ...IN_PROGRESS, status: SubmissionStatus.SUBMITTED, due_at: "2026-11-01T19:59:00Z" },
    ]);
    await renderHome();

    const open = screen.getByRole("region", { name: "Up next" });
    const [handedIn] = within(screen.getByRole("list", { name: "Submitted" })).getAllByRole("listitem");
    expect(open.querySelector("time")?.getAttribute("dateTime")).toBe("2099-12-08T19:59:00Z");
    expect(open.textContent).toContain("In ");
    expect(handedIn.querySelector("time")).not.toBeNull();
    expect(handedIn.textContent).not.toContain("Past due");
  });
});

