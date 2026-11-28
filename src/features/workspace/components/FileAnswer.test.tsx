import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { ApiError } from "@/lib/api";

import type { AnswerFileActions } from "../types";
import { FileAnswer } from "./FileAnswer";

const ATTACHED = JSON.stringify([{ path: "s/q/1.png", name: "graph.png", caption: "Schedule 1" }]);

let actions: AnswerFileActions & { upload: ReturnType<typeof vi.fn>; link: ReturnType<typeof vi.fn> };
const open = vi.fn();

beforeEach(() => {
  actions = {
    upload: vi.fn().mockResolvedValue({ path: "s/q/2.pdf", name: "work.pdf" }),
    link: vi.fn().mockResolvedValue("https://storage.test/signed"),
  };
  open.mockReset();
  vi.stubGlobal("open", open);
});

async function renderFiles(value = "", readOnly = false) {
  const onChange = vi.fn();
  render(<FileAnswer questionId="q" value={value} ariaLabel="Your answer to question 1" onChange={onChange} actions={actions} readOnly={readOnly} />);
  await act(async () => {});
  return onChange;
}

function choose(file: File) {
  const input = document.querySelector<HTMLInputElement>('input[type="file"]');
  if (!input) throw new Error("no file input");
  return act(async () => {
    fireEvent.change(input, { target: { files: [file] } });
  });
}

describe("FileAnswer", () => {
  it("attaches a chosen file to the answer with an empty caption", async () => {
    const onChange = await renderFiles();

    await choose(new File(["%PDF-"], "work.pdf", { type: "application/pdf" }));

    expect(actions.upload).toHaveBeenCalledWith("q", expect.any(File));
    expect(JSON.parse(onChange.mock.calls[0][0])).toEqual([{ path: "s/q/2.pdf", name: "work.pdf", caption: "" }]);
  });

  it("says why a file wasn't attached", async () => {
    actions.upload.mockRejectedValue(new ApiError("Attach a PDF, PNG or JPEG file", 415, "unsupported", null));
    const onChange = await renderFiles();

    await choose(new File(["x"], "notes.docx"));

    expect(onChange).not.toHaveBeenCalled();
    expect(screen.getByRole("alert").textContent).toBe("Attach a PDF, PNG or JPEG file");
  });

  it("lets the student caption, preview, open and remove an attached file", async () => {
    const onChange = await renderFiles(ATTACHED);
    const item = within(screen.getByRole("list", { name: "Attached files" })).getByRole("listitem");

    expect(within(item).getByRole("img", { name: "Schedule 1" }).getAttribute("src")).toBe("https://storage.test/signed");

    fireEvent.change(within(item).getByLabelText("What does it show?"), { target: { value: "Schedule 1: no cycle" } });
    expect(JSON.parse(onChange.mock.calls.at(-1)?.[0])[0].caption).toBe("Schedule 1: no cycle");

    await act(async () => {
      fireEvent.click(within(item).getByRole("button", { name: "Open graph.png" }));
    });
    expect(open).toHaveBeenCalledWith("https://storage.test/signed", "_blank", "noopener,noreferrer");

    fireEvent.click(within(item).getByRole("button", { name: "Remove graph.png" }));
    expect(JSON.parse(onChange.mock.calls.at(-1)?.[0])).toEqual([]);
  });

  it("stops offering to attach at the limit", async () => {
    const five = JSON.stringify(Array.from({ length: 5 }, (_, i) => ({ path: `s/q/${i}.pdf`, name: `${i}.pdf`, caption: "" })));
    await renderFiles(five);

    expect(screen.queryByRole("button", { name: /Attach/ })).toBeNull();
    expect(screen.getByText(/the most files one question takes/)).toBeDefined();
  });

  it("shows the files read-only after the attempt", async () => {
    await renderFiles(ATTACHED, true);

    expect(screen.queryByRole("button", { name: /Attach|Remove/ })).toBeNull();
    expect(screen.queryByRole("textbox")).toBeNull();
    expect(screen.getByText("Schedule 1")).toBeDefined();
    expect(screen.getByRole("button", { name: "Open graph.png" })).toBeDefined();
  });
});
