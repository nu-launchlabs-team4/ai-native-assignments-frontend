import { MAX_URL_CHARS } from "@/lib/constants";

// The same rules as the backend's app/submissions/answers.py, so the browser never sends
// a link the backend would refuse.

/** A link answer's links, by label. An empty or unreadable answer has none. */
export function parseLinks(content: string): Record<string, string> {
  if (content.trim() === "") return {};
  try {
    const data: unknown = JSON.parse(content);
    if (data === null || typeof data !== "object" || Array.isArray(data)) return {};
    return Object.fromEntries(
      Object.entries(data).filter((entry): entry is [string, string] => typeof entry[1] === "string"),
    );
  } catch {
    return {};
  }
}

/** The answer string for a set of links, one entry per label in the question's order. */
export function serializeLinks(labels: readonly string[], links: Readonly<Record<string, string>>): string {
  return JSON.stringify(Object.fromEntries(labels.map((label) => [label, links[label] ?? ""])));
}

/** A full https address with a domain, no spaces, and not too long. */
export function isValidUrl(url: string): boolean {
  if (url.length > MAX_URL_CHARS || /\s/.test(url)) return false;
  try {
    const parsed = new URL(url);
    return parsed.protocol === "https:" && parsed.hostname.includes(".");
  } catch {
    return false;
  }
}

/** Whether every link the question asks for is given. */
export function allLinksGiven(labels: readonly string[], content: string): boolean {
  const links = parseLinks(content);
  return labels.every((label) => (links[label] ?? "").trim() !== "");
}
