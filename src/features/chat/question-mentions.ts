// The tutor names questions by number ("In Question 2", backend #84). These turn those
// mentions into links and markers. Only numbers of real questions count.

/** "Question 2", "question 2", "Q 2" or "Q2". */
const MENTION = /\b(?:[Qq]uestion|Q) ?(\d{1,3})\b/g;

/** The in-page address a mention links to. Only `#` links, which react-markdown allows. */
const HREF_PREFIX = "#question-";

/** The question number a mention link points to, or null for any other link. */
export function questionFromHref(href: string | undefined): number | null {
  if (!href?.startsWith(HREF_PREFIX)) return null;
  const number = Number(href.slice(HREF_PREFIX.length));
  return Number.isInteger(number) && number > 0 ? number : null;
}

function isQuestion(number: number, questionCount: number): boolean {
  return number >= 1 && number <= questionCount;
}

// Code and math are quoted, not prose: "Q2" in a variable name isn't a mention.
const QUOTED = /```[\s\S]*?```|`[^`]*`|\$\$[\s\S]*?\$\$|\$[^$\n]*\$/g;

/** The questions a reply mentions, each once, in question order. */
export function mentionedQuestions(text: string, questionCount: number): number[] {
  const numbers = new Set<number>();
  for (const match of text.replace(QUOTED, " ").matchAll(MENTION)) {
    const number = Number(match[1]);
    if (isQuestion(number, questionCount)) numbers.add(number);
  }
  return [...numbers].sort((a, b) => a - b);
}

// A small slice of the Markdown tree (mdast): enough to find text and wrap mentions in links.
interface MdNode {
  type: string;
  value?: string;
  url?: string;
  children?: MdNode[];
}

// Nodes whose text is never a mention: existing links, code and math.
const SKIP = new Set(["link", "linkReference", "inlineCode", "code", "inlineMath", "math"]);

function linkMentions(text: string, questionCount: number): MdNode[] {
  const pieces: MdNode[] = [];
  let last = 0;
  for (const match of text.matchAll(MENTION)) {
    const number = Number(match[1]);
    if (!isQuestion(number, questionCount)) continue;
    const start = match.index;
    if (start > last) pieces.push({ type: "text", value: text.slice(last, start) });
    pieces.push({ type: "link", url: `${HREF_PREFIX}${number}`, children: [{ type: "text", value: match[0] }] });
    last = start + match[0].length;
  }
  if (last === 0) return [{ type: "text", value: text }];
  if (last < text.length) pieces.push({ type: "text", value: text.slice(last) });
  return pieces;
}

function visit(node: MdNode, questionCount: number): void {
  if (!node.children || SKIP.has(node.type)) return;
  node.children = node.children.flatMap((child) =>
    child.type === "text" && child.value ? linkMentions(child.value, questionCount) : [child],
  );
  for (const child of node.children) visit(child, questionCount);
}

/**
 * A remark plugin that turns "Question N" in prose into a `#question-N` link, for questions
 * 1 to `questionCount`. Render those links with `questionFromHref`.
 */
export function remarkQuestionLinks(questionCount: number) {
  return () => (tree: unknown) => visit(tree as MdNode, questionCount);
}
