import { describe, expect, it } from "vitest";

import { dueText, fromLocalInput, toLocalInput } from "./due-date";

const NOW = new Date("2026-11-30T15:00:00Z"); // 10 AM in New York
const NEW_YORK = "America/New_York";

describe("dueText", () => {
  it("shows the date in the time zone, with how many days are left", () => {
    expect(dueText("2026-12-08T19:59:00Z", NOW, NEW_YORK)).toEqual({
      date: "Tue, Dec 8, 2:59 PM EST",
      relative: "In 8 days",
      past: false,
    });
  });

  it.each([
    ["2026-11-30T23:00:00Z", "Today"],
    // 9 AM tomorrow in New York, less than 24 hours away: still "tomorrow".
    ["2026-12-01T14:00:00Z", "Tomorrow"],
  ])("counts calendar days, not hours: %s", (due, relative) => {
    expect(dueText(due, NOW, NEW_YORK).relative).toBe(relative);
  });

  it("says when it's past due", () => {
    expect(dueText("2026-11-30T14:00:00Z", NOW, NEW_YORK)).toMatchObject({ relative: "Past due", past: true });
  });

  it("uses the viewer's own calendar: 11 PM in New York is already tomorrow in UTC", () => {
    const lateEvening = new Date("2026-12-01T04:00:00Z"); // Nov 30, 11 PM in New York
    expect(dueText("2026-12-01T16:00:00Z", lateEvening, NEW_YORK).relative).toBe("Tomorrow");
    expect(dueText("2026-12-01T16:00:00Z", lateEvening, "UTC").relative).toBe("Today");
  });
});

describe("local input", () => {
  it("round-trips a due date through a datetime-local field", () => {
    const iso = fromLocalInput("2026-12-08T14:59");
    expect(iso).not.toBeNull();
    expect(toLocalInput(iso)).toBe("2026-12-08T14:59");
  });

  it("treats an empty field as no due date", () => {
    expect(fromLocalInput("")).toBeNull();
    expect(toLocalInput(null)).toBe("");
  });
});
