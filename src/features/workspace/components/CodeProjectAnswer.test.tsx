import { fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { parseProject, serializeProject } from "../project";
import { CodeProjectAnswer } from "./CodeProjectAnswer";

// Monaco can't run in jsdom: a text area with the same name, language and read-only state.
vi.mock("./CodeEditor", () => ({
  CodeEditor: ({ value, ariaLabel, language, onChange, readOnly }: { value: string; ariaLabel: string; language: string; onChange?: (v: string) => void; readOnly?: boolean }) => (
    <textarea aria-label={ariaLabel} data-language={language} value={value} readOnly={readOnly} onChange={(event) => onChange?.(event.target.value)} />
  ),
}));

const STARTERS = [
  { path: "jsontree/JsonNode.java", content: "abstract class JsonNode {}", readOnly: true },
  { path: "jsontree/JsonString.java", content: "", readOnly: false },
];

function renderProject(readOnly = false) {
  let value = serializeProject({ "jsontree/JsonNode.java": "abstract class JsonNode {}", "jsontree/JsonString.java": "" });
  const view = { rerender: () => {} };
  const onChange = vi.fn((next: string) => {
    value = next;
    view.rerender();
  });
  const ui = () => (
    <CodeProjectAnswer value={value} ariaLabel="Your answer to question 1" onChange={onChange} language="java" starterFiles={STARTERS} readOnly={readOnly} />
  );
  const { rerender } = render(ui());
  view.rerender = () => rerender(ui());
  return { current: () => parseProject(value) };
}

describe("CodeProjectAnswer", () => {
  it("opens the first file the student can edit, in its language", () => {
    renderProject();

    const editor = screen.getByLabelText("jsontree/JsonString.java, Your answer to question 1");
    expect(editor.getAttribute("data-language")).toBe("java");
    expect((editor as HTMLTextAreaElement).readOnly).toBe(false);
  });

  it("edits the open file", () => {
    const project = renderProject();

    fireEvent.change(screen.getByLabelText("jsontree/JsonString.java, Your answer to question 1"), {
      target: { value: "class JsonString extends JsonNode {}" },
    });

    expect(project.current()["jsontree/JsonString.java"]).toBe("class JsonString extends JsonNode {}");
  });

  it("keeps provided files read-only, without rename or delete", () => {
    renderProject();
    const files = screen.getByRole("navigation", { name: "Project files" });

    fireEvent.click(within(files).getByRole("button", { name: "jsontree/JsonNode.java (read-only)" }));

    expect((screen.getByLabelText("jsontree/JsonNode.java, Your answer to question 1") as HTMLTextAreaElement).readOnly).toBe(true);
    expect(within(files).queryByRole("button", { name: "Delete jsontree/JsonNode.java" })).toBeNull();
    expect(screen.getByText("(provided, read-only)")).toBeDefined();
  });

  it("adds, renames and deletes the student's own files", () => {
    const project = renderProject();

    fireEvent.change(screen.getByLabelText("New file path"), { target: { value: "test/JsonStringTest.java" } });
    fireEvent.click(screen.getByRole("button", { name: "Add file" }));
    expect(Object.keys(project.current())).toContain("test/JsonStringTest.java");

    // A new file opens, which shows its Rename and Delete.
    fireEvent.click(screen.getByRole("button", { name: "Rename test/JsonStringTest.java" }));
    fireEvent.change(screen.getByLabelText("New path for test/JsonStringTest.java"), { target: { value: "test/StringTest.java" } });
    fireEvent.click(screen.getByRole("button", { name: "Save" }));
    expect(Object.keys(project.current())).toContain("test/StringTest.java");

    fireEvent.click(screen.getByRole("button", { name: "Delete test/StringTest.java" }));
    expect(Object.keys(project.current())).toEqual(["jsontree/JsonNode.java", "jsontree/JsonString.java"]);
  });

  it("refuses a path that's taken or unsafe", () => {
    renderProject();

    fireEvent.change(screen.getByLabelText("New file path"), { target: { value: "../escape.java" } });
    fireEvent.click(screen.getByRole("button", { name: "Add file" }));

    expect(screen.getByRole("alert").textContent).toContain("Use letters, digits");
  });

  it("is read-only after the attempt", () => {
    renderProject(true);

    expect(screen.queryByRole("button", { name: "Add file" })).toBeNull();
    expect(screen.queryByRole("button", { name: /^Delete/ })).toBeNull();
    expect((screen.getByLabelText("jsontree/JsonString.java, Your answer to question 1") as HTMLTextAreaElement).readOnly).toBe(true);
  });

  it("shows Run tests only when the project's tests can run", () => {
    const value = serializeProject({ "jsontree/JsonString.java": "" });
    const tests = { questionId: "q1", actions: { run: vi.fn(), latest: vi.fn().mockResolvedValue(null) } };
    const { rerender } = render(
      <CodeProjectAnswer value={value} ariaLabel="Answer" onChange={vi.fn()} language="java" starterFiles={[]} />,
    );
    expect(screen.queryByRole("button", { name: "Run tests" })).toBeNull();

    rerender(
      <CodeProjectAnswer value={value} ariaLabel="Answer" onChange={vi.fn()} language="java" starterFiles={[]} tests={tests} />,
    );

    expect(screen.getByRole("button", { name: "Run tests" })).toBeDefined();
    expect(tests.actions.latest).toHaveBeenCalledWith("q1");
  });
});
