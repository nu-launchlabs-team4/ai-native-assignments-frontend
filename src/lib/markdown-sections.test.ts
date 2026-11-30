import { describe, expect, it } from "vitest";

import { splitSections } from "./markdown-sections";

describe("splitSections", () => {
  it("splits a handout into its ## sections, keeping the text before them", () => {
    const text = "Read this first.\n\n## Overview\n\nRun two models.\n\n## What you need\n\n- 8 GB of memory";

    expect(splitSections(text)).toEqual({
      intro: "Read this first.",
      sections: [
        { title: "Overview", body: "Run two models." },
        { title: "What you need", body: "- 8 GB of memory" },
      ],
    });
  });

  it("ignores ## inside a code block and keeps ### inside its section", () => {
    const text = ["## Setup", "", "### Windows", "", "```bash", "## not a heading", "```", "## Done ##"].join("\n");

    const { sections } = splitSections(text);

    expect(sections.map((s) => s.title)).toEqual(["Setup", "Done"]);
    expect(sections[0].body).toContain("### Windows");
    expect(sections[0].body).toContain("## not a heading");
  });

  it("leaves text without sections as the intro", () => {
    expect(splitSections("Just a paragraph.\n- and a list")).toEqual({
      intro: "Just a paragraph.\n- and a list",
      sections: [],
    });
  });
});
