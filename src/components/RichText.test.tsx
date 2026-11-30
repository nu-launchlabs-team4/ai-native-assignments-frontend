import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { RichText } from "./RichText";

describe("RichText", () => {
  it("formats a handout: headings, steps, code, a table and bold", () => {
    const text = [
      "## What you need",
      "",
      "| Item | Minimum |",
      "|---|---|",
      "| Memory | 8 GB |",
      "",
      "1. Run `curl` 3 times.",
      "2. Set `\"temperature\": 0`.",
      "",
      "```bash",
      "curl http://localhost:11434/api/chat -d @review.json",
      "```",
      "",
      "A correct reviewer must answer **REJECT**.",
    ].join("\n");
    render(<RichText text={text} />);

    expect(screen.getByRole("heading", { name: "What you need" })).toBeDefined();
    expect(within(screen.getByRole("table")).getByRole("cell", { name: "8 GB" })).toBeDefined();
    const steps = within(screen.getByRole("list")).getAllByRole("listitem");
    expect(steps.map((step) => step.textContent)).toEqual(["Run curl 3 times.", 'Set "temperature": 0.']);
    expect(screen.getByText("curl http://localhost:11434/api/chat -d @review.json").tagName).toBe("CODE");
    expect(screen.getByText("REJECT").tagName).toBe("STRONG");
  });

  it("shows a single line break as one, for text a professor typed", () => {
    const { container } = render(<RichText text={"Line one\nLine two"} />);

    expect(container.querySelector("p br")).not.toBeNull();
  });

  it("drops raw HTML and keeps links safe", () => {
    const { container } = render(
      <RichText
        text={'<script>alert(1)</script>\n\nSome <b>bold</b> text, [safe](https://ollama.com) and [bad](javascript:alert(1))'}
      />,
    );

    expect(container.querySelector("script, b")).toBeNull();
    expect(container.textContent).not.toContain("alert(1)</script>");
    expect(container.textContent).toContain("Some bold text");
    const safe = screen.getByRole("link", { name: "safe (opens in a new tab)" });
    expect(safe.getAttribute("href")).toBe("https://ollama.com");
    expect(safe.getAttribute("target")).toBe("_blank");
    expect(safe.getAttribute("rel")).toBe("noopener noreferrer");
    expect(screen.queryByRole("link", { name: /bad/ })?.getAttribute("href") ?? "").not.toContain("javascript");
  });

  it("renders inline and block math when math is on, with MathML for screen readers", () => {
    const { container } = render(<RichText text={"The sum is $n^2$.\n\n$$\n\\frac{a}{b}\n$$"} math />);

    expect(container.querySelectorAll(".katex")).toHaveLength(2);
    expect(container.querySelector(".katex-display")).not.toBeNull();
    expect(container.querySelector("math annotation")?.textContent).toBe("n^2");
  });

  it("leaves dollar signs alone when math is off, so prices stay prices", () => {
    const { container } = render(<RichText text="Tickets cost $5 and $10." />);

    expect(container.querySelector(".katex")).toBeNull();
    expect(container.textContent).toBe("Tickets cost $5 and $10.");
  });

  it("shows broken LaTeX as its source instead of failing", () => {
    const { container } = render(<RichText text={"Try $\\frac{1}{$ here."} math />);

    expect(container.textContent).toContain("here.");
    expect(container.textContent).toContain("\\frac{1}{");
  });

  it("doesn't run untrusted LaTeX commands such as links", () => {
    const { container } = render(<RichText text={"$\\href{javascript:alert(1)}{x}$"} math />);

    expect(container.querySelector("a")).toBeNull();
  });
});
