import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { LinkAnswer } from "./LinkAnswer";

const LABELS = ["Deployed app", "Source repository"];

function renderLinks(value = "", readOnly = false) {
  const onChange = vi.fn();
  render(<LinkAnswer labels={LABELS} value={value} ariaLabel="Your answer to question 1" onChange={onChange} readOnly={readOnly} />);
  return onChange;
}

describe("LinkAnswer", () => {
  it("has a labelled field for each link", () => {
    renderLinks();

    expect(screen.getByRole("group", { name: "Your answer to question 1" })).toBeDefined();
    expect(screen.getByLabelText("Deployed app")).toBeDefined();
    expect(screen.getByLabelText("Source repository")).toBeDefined();
  });

  it("saves a full https address", () => {
    const onChange = renderLinks();

    fireEvent.change(screen.getByLabelText("Deployed app"), { target: { value: " https://kambaz.vercel.app " } });

    expect(JSON.parse(onChange.mock.calls[0][0])).toEqual({
      "Deployed app": "https://kambaz.vercel.app",
      "Source repository": "",
    });
  });

  it("doesn't save a half-typed link, and says why", () => {
    const onChange = renderLinks();
    const field = screen.getByLabelText("Deployed app");

    fireEvent.change(field, { target: { value: "kambaz.vercel" } });

    expect(onChange).not.toHaveBeenCalled();
    expect(field.getAttribute("aria-invalid")).toBe("true");
    const error = document.getElementById(field.getAttribute("aria-describedby") ?? "");
    expect(error?.textContent).toContain("Use a full https:// address");
  });

  it("saves a cleared link", () => {
    const onChange = renderLinks(JSON.stringify({ "Deployed app": "https://a.vercel.app", "Source repository": "" }));

    fireEvent.change(screen.getByLabelText("Deployed app"), { target: { value: "" } });

    expect(JSON.parse(onChange.mock.calls[0][0])["Deployed app"]).toBe("");
  });

  it("offers to open a saved link in a new tab, safely", () => {
    renderLinks(JSON.stringify({ "Deployed app": "https://a.vercel.app", "Source repository": "" }));

    const open = screen.getByRole("link", { name: "Open (opens in a new tab)" });
    expect(open.getAttribute("href")).toBe("https://a.vercel.app");
    expect(open.getAttribute("rel")).toBe("noopener noreferrer");
  });

  it("shows the links read-only, with any missing one marked", () => {
    renderLinks(JSON.stringify({ "Deployed app": "https://a.vercel.app", "Source repository": "" }), true);

    expect(screen.queryByRole("textbox")).toBeNull();
    expect(screen.getByRole("link", { name: "https://a.vercel.app (opens in a new tab)" })).toBeDefined();
    expect(screen.getByText("Not given")).toBeDefined();
  });
});
