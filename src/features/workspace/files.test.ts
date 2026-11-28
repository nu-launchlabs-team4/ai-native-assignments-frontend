import { describe, expect, it } from "vitest";

import { isImage, parseFiles, serializeFiles } from "./files";

describe("file answers", () => {
  it("reads and writes the files with exactly the backend's keys", () => {
    const content = serializeFiles([{ path: "s/q/a.png", name: "graph.png", caption: "T1 → T2" }]);

    expect(JSON.parse(content)).toEqual([{ path: "s/q/a.png", name: "graph.png", caption: "T1 → T2" }]);
    expect(parseFiles(content)[0].caption).toBe("T1 → T2");
  });

  it("treats an empty or unreadable answer as no files", () => {
    expect(parseFiles("")).toEqual([]);
    expect(parseFiles("not json")).toEqual([]);
    expect(parseFiles('{"a": 1}')).toEqual([]);
  });

  it("previews images, not PDFs", () => {
    expect(isImage({ path: "s/q/a.png", name: "x", caption: "" })).toBe(true);
    expect(isImage({ path: "s/q/a.jpg", name: "x", caption: "" })).toBe(true);
    expect(isImage({ path: "s/q/a.pdf", name: "x.png", caption: "" })).toBe(false);
  });
});
