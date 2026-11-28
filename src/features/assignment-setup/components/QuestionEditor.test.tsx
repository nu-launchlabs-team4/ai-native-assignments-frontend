import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { AnswerType } from "@/lib/constants";

import type { SetupQuestion } from "../types";
import { QuestionEditor } from "./QuestionEditor";

const CODE_QUESTION: SetupQuestion = {
  id: "q1",
  position: 1,
  prompt: "Write count_vowels(text).",
  answer_type: AnswerType.CODE,
  language: "python",
  starter_code: null,
  link_labels: null,
  starter_files: null,
  rubric: null,
};

function renderEditor(question: SetupQuestion = CODE_QUESTION) {
  const onChange = vi.fn();
  render(<QuestionEditor question={question} questionNumber={1} onChange={onChange} />);
  return onChange;
}

describe("QuestionEditor", () => {
  it("shows the question text, answer type and language", () => {
    renderEditor();

    expect(screen.getByRole("heading", { name: "Question 1" })).toBeDefined();
    expect(screen.getByLabelText<HTMLTextAreaElement>("Question text").value).toBe(CODE_QUESTION.prompt);
    expect(screen.getByRole("group", { name: "Answer type" })).toBeDefined();
    expect(screen.getByRole<HTMLInputElement>("radio", { name: "Code" }).checked).toBe(true);
    expect(screen.getByLabelText<HTMLSelectElement>("Language").value).toBe("python");
  });

  it("sends the edited question text", () => {
    const onChange = renderEditor();

    fireEvent.change(screen.getByLabelText("Question text"), { target: { value: "New text" } });

    expect(onChange).toHaveBeenCalledWith({ ...CODE_QUESTION, prompt: "New text" });
  });

  it("clears the language when the answer type changes from code", () => {
    const onChange = renderEditor();

    fireEvent.click(screen.getByRole("radio", { name: "Written" }));

    expect(onChange).toHaveBeenCalledWith({ ...CODE_QUESTION, answer_type: AnswerType.TEXT, language: null });
  });

  it("sends the chosen language", () => {
    const onChange = renderEditor();

    fireEvent.change(screen.getByLabelText("Language"), { target: { value: "java" } });

    expect(onChange).toHaveBeenCalledWith({ ...CODE_QUESTION, language: "java" });
  });

  it("hides the language for questions that are not code", () => {
    renderEditor({ ...CODE_QUESTION, answer_type: AnswerType.MATH, language: null });

    expect(screen.queryByLabelText("Language")).toBeNull();
  });

  it("keeps a detected language that is not in the list", () => {
    renderEditor({ ...CODE_QUESTION, language: "rust" });

    expect(screen.getByLabelText<HTMLSelectElement>("Language").value).toBe("rust");
  });

  it("flags empty question text", () => {
    renderEditor({ ...CODE_QUESTION, prompt: "" });

    const textArea = screen.getByLabelText("Question text");
    expect(textArea.getAttribute("aria-invalid")).toBe("true");
    expect(screen.getByText("Question text is required.")).toBeDefined();
  });

  it("offers links and lets the professor name, add and remove them", () => {
    const links = { ...CODE_QUESTION, answer_type: AnswerType.LINK, language: null, link_labels: ["Deployed app", "Source repository"] };
    const onChange = renderEditor(links);

    fireEvent.change(screen.getByLabelText("Link 1 name"), { target: { value: "Vercel app" } });
    expect(onChange).toHaveBeenLastCalledWith({ ...links, link_labels: ["Vercel app", "Source repository"] });

    fireEvent.click(screen.getByRole("button", { name: "Add a link" }));
    expect(onChange).toHaveBeenLastCalledWith({ ...links, link_labels: ["Deployed app", "Source repository", ""] });

    fireEvent.click(screen.getByRole("button", { name: "Remove link 2, Source repository" }));
    expect(onChange).toHaveBeenLastCalledWith({ ...links, link_labels: ["Deployed app"] });
  });

  it("switching to links fills in the default links", () => {
    const onChange = renderEditor();

    fireEvent.click(screen.getByRole("radio", { name: "Links" }));

    expect(onChange).toHaveBeenLastCalledWith(
      expect.objectContaining({ answer_type: AnswerType.LINK, language: null, link_labels: ["Deployed app", "Source repository"] }),
    );
  });

  it("flags links without a name", () => {
    renderEditor({ ...CODE_QUESTION, answer_type: AnswerType.LINK, language: null, link_labels: [""] });

    expect(screen.getByText("Name every link.")).toBeDefined();
  });

  it("builds a rubric: add, fill in, reorder and remove criteria", () => {
    const rubric = [
      { title: "Graph correct", description: "", points: 4 },
      { title: "Justified", description: "", points: 3 },
    ];
    const onChange = renderEditor({ ...CODE_QUESTION, rubric });

    expect(screen.getByText("7 points")).toBeDefined();

    fireEvent.change(screen.getByLabelText("Criterion 1"), { target: { value: "Precedence graph correct" } });
    expect(onChange).toHaveBeenLastCalledWith(expect.objectContaining({ rubric: [{ ...rubric[0], title: "Precedence graph correct" }, rubric[1]] }));

    fireEvent.change(screen.getAllByLabelText("Points")[1], { target: { value: "5" } });
    expect(onChange).toHaveBeenLastCalledWith(expect.objectContaining({ rubric: [rubric[0], { ...rubric[1], points: 5 }] }));

    fireEvent.click(screen.getByRole("button", { name: "Move Justified up" }));
    expect(onChange).toHaveBeenLastCalledWith(expect.objectContaining({ rubric: [rubric[1], rubric[0]] }));

    fireEvent.click(screen.getByRole("button", { name: "Remove Graph correct" }));
    expect(onChange).toHaveBeenLastCalledWith(expect.objectContaining({ rubric: [rubric[1]] }));

    fireEvent.click(screen.getByRole("button", { name: "Add a criterion" }));
    expect(onChange).toHaveBeenLastCalledWith(
      expect.objectContaining({ rubric: [...rubric, { title: "", description: "", points: 1 }] }),
    );
  });

  it("flags a criterion without a title", () => {
    renderEditor({ ...CODE_QUESTION, rubric: [{ title: "", description: "", points: 2 }] });

    expect(screen.getByText("Give every criterion a title.")).toBeDefined();
  });
});
