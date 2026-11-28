import { describe, expect, it } from "vitest";

import { allLinksGiven, isValidUrl, parseLinks, serializeLinks } from "./links";

describe("isValidUrl", () => {
  it.each(["https://kambaz.vercel.app", "https://github.com/akash/kambaz", "https://a.b/path?x=1"])("accepts %s", (url) => {
    expect(isValidUrl(url)).toBe(true);
  });

  it.each(["http://kambaz.vercel.app", "kambaz.vercel.app", "https://not a url", "https://localhost", ""])(
    "refuses %j, like the backend",
    (url) => {
      expect(isValidUrl(url)).toBe(false);
    },
  );
});

describe("link answers", () => {
  it("reads an answer and writes one back in the question's order", () => {
    const labels = ["Deployed app", "Source repository"];
    const content = serializeLinks(labels, { "Source repository": "https://github.com/a/b" });

    expect(JSON.parse(content)).toEqual({ "Deployed app": "", "Source repository": "https://github.com/a/b" });
    expect(parseLinks(content)["Source repository"]).toBe("https://github.com/a/b");
  });

  it("treats an empty or unreadable answer as no links", () => {
    expect(parseLinks("")).toEqual({});
    expect(parseLinks("not json")).toEqual({});
    expect(parseLinks("[1, 2]")).toEqual({});
  });

  it("needs every link to count as given", () => {
    expect(allLinksGiven(["A", "B"], JSON.stringify({ A: "https://a.dev", B: "" }))).toBe(false);
    expect(allLinksGiven(["A", "B"], JSON.stringify({ A: "https://a.dev", B: "https://b.dev" }))).toBe(true);
  });
});
