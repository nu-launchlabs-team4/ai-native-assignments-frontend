import { MAX_PROJECT_FILES, MAX_PROJECT_PATH_CHARS, PROJECT_PATH_PATTERN } from "@/lib/constants";

// A code project answer is its files, like the backend's app/submissions/answers.py:
// {"jsontree/JsonNode.java": "…", …}.

export type ProjectFiles = Readonly<Record<string, string>>;

export interface StarterFile {
  path: string;
  content: string;
  readOnly: boolean;
}

/** A code project answer's files by path. An empty or unreadable answer has none. */
export function parseProject(content: string): Record<string, string> {
  if (content.trim() === "") return {};
  try {
    const data: unknown = JSON.parse(content);
    if (data === null || typeof data !== "object" || Array.isArray(data)) return {};
    return Object.fromEntries(Object.entries(data).filter((entry): entry is [string, string] => typeof entry[1] === "string"));
  } catch {
    return {};
  }
}

/** The answer string for a set of files, in path order. */
export function serializeProject(files: ProjectFiles): string {
  return JSON.stringify(Object.fromEntries(Object.keys(files).sort().map((path) => [path, files[path]])));
}

/** The answer a code project starts from: its starter files. */
export function starterProject(starters: readonly StarterFile[]): string {
  return serializeProject(Object.fromEntries(starters.map((file) => [file.path, file.content])));
}

/** Whether the student has changed or added a file, by the backend's rule. */
export function projectChanged(content: string, starters: readonly StarterFile[]): boolean {
  const files = parseProject(content);
  const anyCode = Object.values(files).some((code) => code.trim() !== "");
  return anyCode && serializeProject(files) !== starterProject(starters);
}

/** Why a file path can't be used, or null. `exceptPath` is the file being renamed. */
export function pathProblem(files: ProjectFiles, path: string, exceptPath?: string): string | null {
  const trimmed = path.trim();
  if (trimmed === "") return "Give the file a path, such as jsontree/JsonNode.java.";
  if (trimmed.length > MAX_PROJECT_PATH_CHARS || !PROJECT_PATH_PATTERN.test(trimmed)) {
    return "Use letters, digits, - and _, with / between folders, such as src/Main.java.";
  }
  if (trimmed !== exceptPath && trimmed in files) return `There's already a file called ${trimmed}.`;
  if (exceptPath === undefined && Object.keys(files).length >= MAX_PROJECT_FILES) {
    return `A project can have at most ${MAX_PROJECT_FILES} files.`;
  }
  return null;
}

// Monaco language ids by file extension. Anything else uses the question's language.
const LANGUAGES_BY_EXTENSION: Readonly<Record<string, string>> = {
  java: "java",
  py: "python",
  js: "javascript",
  ts: "typescript",
  c: "c",
  h: "c",
  cpp: "cpp",
  hpp: "cpp",
  json: "json",
  md: "markdown",
  txt: "plaintext",
  sql: "sql",
  html: "html",
  css: "css",
};

/** The editor language for a file, from its extension. */
export function languageForPath(path: string, fallback: string): string {
  const extension = path.split(".").pop()?.toLowerCase() ?? "";
  return LANGUAGES_BY_EXTENSION[extension] ?? fallback;
}
