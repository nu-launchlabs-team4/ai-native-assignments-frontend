import { act, fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import type { AssignmentClient } from "../assignment-client";
import { MOCK_DRAFT } from "../mock-draft";
import { PreviousAssignmentPicker } from "./PreviousAssignmentPicker";

function client(list: () => Promise<typeof MOCK_DRAFT[]>): AssignmentClient {
  return { save: vi.fn(), publish: vi.fn(), listCourseAssignments: vi.fn(list), countStudentsWithWork: vi.fn(), remove: vi.fn() };
}

async function renderPicker(list: () => Promise<typeof MOCK_DRAFT[]>, value: string | null = null) {
  const onChange = vi.fn();
  const c = client(list);
  render(<PreviousAssignmentPicker client={c} courseId="c1" assignmentId="a3" value={value} onChange={onChange} />);
  await act(async () => {});
  return { onChange, c };
}

describe("PreviousAssignmentPicker", () => {
  it("offers the course's other assignments, not this one", async () => {
    const { c } = await renderPicker(() =>
      Promise.resolve([
        { ...MOCK_DRAFT, id: "a2", title: "A2: JSON parser" },
        { ...MOCK_DRAFT, id: "a3", title: "A3: JSON tree" },
      ]),
    );

    expect(c.listCourseAssignments).toHaveBeenCalledWith("c1");
    const options = [...screen.getByLabelText<HTMLSelectElement>("Builds on").options].map((option) => option.text);
    expect(options).toEqual(["Nothing: a new assignment", "A2: JSON parser"]);
  });

  it("sets and clears the assignment it builds on", async () => {
    const { onChange } = await renderPicker(() => Promise.resolve([{ ...MOCK_DRAFT, id: "a2", title: "A2: JSON parser" }]));
    const select = screen.getByLabelText("Builds on");

    fireEvent.change(select, { target: { value: "a2" } });
    fireEvent.change(select, { target: { value: "" } });

    expect(onChange.mock.calls).toEqual([["a2"], [null]]);
  });

  it("explains when the list can't load", async () => {
    await renderPicker(() => Promise.reject(new Error("offline")));

    expect(screen.getByText(/Couldn't load the course's assignments/)).toBeDefined();
  });
});
