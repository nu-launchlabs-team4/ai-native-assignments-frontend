export interface TextSection {
  title: string;
  /** The section's Markdown, without its heading. */
  body: string;
}

export interface SectionedText {
  /** Text before the first section heading, if any. */
  intro: string;
  sections: TextSection[];
}

const SECTION_HEADING = /^##\s+(.+?)\s*#*\s*$/;
const FENCE = /^\s*(```|~~~)/;

/**
 * Split Markdown into its `## ` sections, such as an assignment's "Overview" and "What you
 * need". A `##` line inside a code block isn't a heading, and deeper headings (`###`) stay
 * inside their section.
 */
export function splitSections(markdown: string): SectionedText {
  const intro: string[] = [];
  const sections: { title: string; lines: string[] }[] = [];
  let fence: string | null = null;

  for (const line of markdown.split("\n")) {
    const fenceMatch = FENCE.exec(line);
    if (fenceMatch) {
      fence = fence === null ? fenceMatch[1] : fence === fenceMatch[1] ? null : fence;
    }
    const heading = fence === null && !fenceMatch ? SECTION_HEADING.exec(line) : null;
    if (heading) {
      sections.push({ title: heading[1], lines: [] });
    } else if (sections.length > 0) {
      sections[sections.length - 1].lines.push(line);
    } else {
      intro.push(line);
    }
  }

  return {
    intro: intro.join("\n").trim(),
    sections: sections.map(({ title, lines }) => ({ title, body: lines.join("\n").trim() })),
  };
}
