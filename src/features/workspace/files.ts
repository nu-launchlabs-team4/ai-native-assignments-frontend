// A file answer is a JSON list of uploaded files, like the backend's app/submissions/answers.py.

export interface AnswerFile {
  /** Where the backend stored it. Opened through a signed link, never directly. */
  path: string;
  /** The student's own file name, for display. */
  name: string;
  /** What the file shows, in the student's words. The AI tutor reads this. */
  caption: string;
}

/** A file answer's files. An empty or unreadable answer has none. */
export function parseFiles(content: string): AnswerFile[] {
  if (content.trim() === "") return [];
  try {
    const data: unknown = JSON.parse(content);
    if (!Array.isArray(data)) return [];
    return data
      .filter((item): item is Record<string, unknown> => item !== null && typeof item === "object")
      .map((item) => ({ path: String(item.path ?? ""), name: String(item.name ?? ""), caption: String(item.caption ?? "") }));
  } catch {
    return [];
  }
}

/** The answer string for a list of files, with exactly the keys the backend accepts. */
export function serializeFiles(files: readonly AnswerFile[]): string {
  return JSON.stringify(files.map(({ path, name, caption }) => ({ path, name, caption })));
}

/** Whether the file is shown as an image preview (PNG or JPEG), going by its stored name. */
export function isImage(file: AnswerFile): boolean {
  return /\.(png|jpe?g)$/i.test(file.path);
}
