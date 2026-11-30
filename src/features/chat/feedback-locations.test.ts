import { describe, expect, it } from "vitest";

import { linesLabel, locationKey, locationsIn, touchesLines } from "./feedback-locations";
import type { FeedbackLocation } from "./types";

const at = (question_id: string, start_line: number, end_line: number, file?: string): FeedbackLocation => ({
  question_id,
  start_line,
  end_line,
  note: "Look here",
  file,
});

describe("feedback locations", () => {
  it("labels one line, a range, and a file in a code project", () => {
    expect(linesLabel(at("q1", 4, 4))).toBe("line 4");
    expect(linesLabel(at("q1", 4, 6))).toBe("lines 4–6");
    expect(linesLabel(at("q1", 4, 6, "utils.py"))).toBe("utils.py, lines 4–6");
  });

  it("gives each location its own key", () => {
    expect(locationKey(at("q1", 4, 6))).not.toBe(locationKey(at("q1", 4, 7)));
    expect(locationKey(at("q1", 4, 6, "a.py"))).not.toBe(locationKey(at("q1", 4, 6, "b.py")));
  });

  it("picks the locations in one question, and in one file when asked", () => {
    const all = [at("q1", 1, 2), at("q2", 3, 3), at("q2", 5, 5, "a.py"), at("q2", 6, 6, "b.py")];

    expect(locationsIn(all, "q1")).toEqual([all[0]]);
    expect(locationsIn(all, "q2", "a.py")).toEqual([all[2]]);
  });

  it("knows when an edit touches a highlighted range", () => {
    expect(touchesLines(5, 5, 4, 6)).toBe(true);
    expect(touchesLines(1, 4, 4, 6)).toBe(true);
    expect(touchesLines(7, 9, 4, 6)).toBe(false);
  });
});
