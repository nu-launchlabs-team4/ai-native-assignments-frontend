import { afterEach, describe, expect, it, vi } from "vitest";

import * as api from "@/lib/api";

import { materialsClient, studentMaterialsClient } from "./materials-client";
import { READY_MATERIAL } from "./testing";

describe("materialsClient", () => {
  afterEach(() => vi.restoreAllMocks());

  it("uploads the PDF as a form to the course", async () => {
    const fetchSpy = vi.spyOn(api, "apiFetch").mockResolvedValue(READY_MATERIAL);
    const file = new File(["%PDF-1.7"], "lecture.pdf", { type: "application/pdf" });

    await materialsClient.upload("c1", file);

    const [path, init] = fetchSpy.mock.calls[0];
    expect(path).toBe("/courses/c1/materials");
    expect(init?.method).toBe("POST");
    expect((init?.body as FormData).get("file")).toBe(file);
  });

  it("calls each material route", async () => {
    const fetchSpy = vi.spyOn(api, "apiFetch").mockResolvedValue({ url: "https://files.example/x.pdf" });

    await materialsClient.get("m1");
    await materialsClient.save("m1", { title: "T", topics: [] });
    await materialsClient.publish("m1");
    await materialsClient.retry("m1");
    await materialsClient.remove("m1");
    expect(await materialsClient.pdfLink("m1")).toBe("https://files.example/x.pdf");

    expect(fetchSpy.mock.calls.map(([path, init]) => `${init?.method ?? "GET"} ${path}`)).toEqual([
      "GET /materials/m1",
      "PATCH /materials/m1",
      "POST /materials/m1/publish",
      "POST /materials/m1/retry",
      "DELETE /materials/m1",
      "GET /materials/m1/pdf-link",
    ]);
  });

  it("treats a course that isn't the professor's as not found", async () => {
    vi.spyOn(api, "apiFetch").mockResolvedValue([{ id: "other", title: "Other" }]);

    await expect(materialsClient.course("c1")).rejects.toMatchObject({ status: 404 });
  });

  it("asks the materials tutor with the passage and loads the student's conversation", async () => {
    const fetchSpy = vi.spyOn(api, "apiFetch").mockResolvedValue({ messages: [] });

    await studentMaterialsClient.history("m1");
    await studentMaterialsClient.ask("m1", { message: "Why?", quote: "Outliers", topic_id: "t1" });
    await studentMaterialsClient.courses();

    expect(fetchSpy.mock.calls).toEqual([
      ["/materials/m1/chat"],
      ["/materials/m1/chat", { method: "POST", body: { message: "Why?", quote: "Outliers", topic_id: "t1" } }],
      ["/student/courses"],
    ]);
  });
});
