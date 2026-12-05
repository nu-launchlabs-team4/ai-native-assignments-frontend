import { MAX_QUOTE_CHARS } from "@/lib/constants";

/** Marks each topic in the reader, so a selection knows which topic it came from. */
export const TOPIC_ATTRIBUTE = "data-topic-id";

/** The drag data type that carries a dragged passage's topic, beside its text/plain. */
export const TOPIC_DRAG_TYPE = "application/x-material-topic";

/** A passage the student wants to ask about, and the topic it came from (null across topics). */
export interface Passage {
  text: string;
  topicId: string | null;
  /** True when the passage was longer than the tutor takes, so only its start is sent. */
  clipped: boolean;
}

/** A passage selected in the reader, with where it is on screen, for the Ask AI button. */
export interface SelectedPassage extends Passage {
  rect: { top: number; bottom: number; left: number; right: number };
}

const BLOCKS = new Set(["P", "LI", "H1", "H2", "H3", "H4", "H5", "H6", "PRE", "DIV", "TR", "BLOCKQUOTE", "SECTION"]);

/** The topic a node sits in, from the nearest element marked with TOPIC_ATTRIBUTE. */
export function topicIdOf(node: Node | null): string | null {
  const element = node instanceof Element ? node : (node?.parentElement ?? null);
  return element?.closest(`[${TOPIC_ATTRIBUTE}]`)?.getAttribute(TOPIC_ATTRIBUTE) ?? null;
}

function textOf(node: Node): string {
  if (node.nodeType === Node.TEXT_NODE) return node.textContent ?? "";
  if (!(node instanceof Element)) return Array.from(node.childNodes).map(textOf).join("");
  // Rendered math holds its LaTeX source, which reads far better to the tutor than the glyphs.
  if (node.classList.contains("katex")) {
    const tex = node.querySelector('annotation[encoding="application/x-tex"]')?.textContent;
    if (tex) return `$${tex}$`;
    return node.querySelector(".katex-html")?.textContent ?? "";
  }
  if (node.getAttribute("aria-hidden") === "true" || node.classList.contains("sr-only")) return "";
  const text = Array.from(node.childNodes).map(textOf).join("");
  if (node.tagName === "TD" || node.tagName === "TH") return `${text} `;
  return BLOCKS.has(node.tagName) ? `${text}\n` : text;
}

/** Tidies a passage: no runs of blank lines or trailing spaces, and at most what the tutor takes. */
export function toPassage(raw: string, topicId: string | null): Passage | null {
  const text = raw
    .split("\n")
    .map((line) => line.replace(/\s+$/, ""))
    .join("\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
  if (!text) return null;
  const clipped = text.length > MAX_QUOTE_CHARS;
  return { text: clipped ? `${text.slice(0, MAX_QUOTE_CHARS - 1)}…` : text, topicId, clipped };
}

/** The text of a range in the reader, with math as LaTeX and one line per paragraph. */
export function rangeText(range: Range): string {
  return textOf(range.cloneContents());
}

/** The topic a range is in, when it starts and ends in the same one. */
export function rangeTopic(range: Range): string | null {
  const start = topicIdOf(range.startContainer);
  return start === topicIdOf(range.endContainer) ? start : null;
}

/** The passage selected inside `container`, or null when nothing (or something elsewhere) is selected. */
export function readSelection(container: HTMLElement | null, selection: Selection | null): SelectedPassage | null {
  if (!container || !selection || selection.isCollapsed || selection.rangeCount === 0) return null;
  const range = selection.getRangeAt(0);
  if (!container.contains(range.commonAncestorContainer)) return null;
  const passage = toPassage(rangeText(range), rangeTopic(range));
  if (!passage) return null;
  const { top, bottom, left, right } = range.getBoundingClientRect();
  return { ...passage, rect: { top, bottom, left, right } };
}
