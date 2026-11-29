import { describe, expect, it } from "vitest";

import { languageForPath, parseProject, pathProblem, projectChanged, serializeProject, starterProject } from "./project";

const STARTERS = [
  { path: "jsontree/JsonNode.java", content: "abstract class JsonNode {}", readOnly: true },
  { path: "jsontree/JsonString.java", content: "", readOnly: false },
];

describe("code project answers", () => {
  it("round-trips files in path order", () => {
    const content = serializeProject({ "b/B.java": "b", "a/A.java": "a" });

    expect(Object.keys(JSON.parse(content))).toEqual(["a/A.java", "b/B.java"]);
    expect(parseProject(content)).toEqual({ "a/A.java": "a", "b/B.java": "b" });
  });

  it("counts as answered only once the student changes or adds a file", () => {
    const start = starterProject(STARTERS);

    expect(projectChanged(start, STARTERS)).toBe(false);
    expect(projectChanged(serializeProject({ ...parseProject(start), "jsontree/JsonString.java": "class JsonString {}" }), STARTERS)).toBe(true);
  });

  it("refuses paths the backend would", () => {
    const files = { "a/A.java": "" };
    expect(pathProblem(files, "../x.java")).toContain("letters, digits");
    expect(pathProblem(files, "/abs.java")).toContain("letters, digits");
    expect(pathProblem(files, "a b.java")).toContain("letters, digits");
    expect(pathProblem(files, "a/A.java")).toBe("There's already a file called a/A.java.");
    expect(pathProblem(files, "a/A.java", "a/A.java")).toBeNull();
    expect(pathProblem(files, "test/ATest.java")).toBeNull();
  });

  it("picks the editor language from the extension", () => {
    expect(languageForPath("jsontree/JsonNode.java", "python")).toBe("java");
    expect(languageForPath("README.md", "java")).toBe("markdown");
    expect(languageForPath("Makefile", "java")).toBe("java");
  });
});
