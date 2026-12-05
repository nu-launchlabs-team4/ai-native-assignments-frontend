import { render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import * as api from "@/lib/api";

import { READY_MATERIAL } from "../testing";
import { MaterialSetupLoader } from "./MaterialSetupLoader";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn() }),
  usePathname: () => "/professor/materials/m1",
}));

describe("MaterialSetupLoader", () => {
  afterEach(() => vi.restoreAllMocks());

  it("loads the material and opens its review page", async () => {
    const fetchSpy = vi.spyOn(api, "apiFetch").mockResolvedValue(READY_MATERIAL);
    render(<MaterialSetupLoader materialId="m1" />);

    expect(await screen.findByRole("heading", { level: 1, name: "Lecture 4 Measures of Center" })).toBeDefined();
    expect(fetchSpy).toHaveBeenCalledWith("/materials/m1");
  });

  it("says when the material isn't the professor's", async () => {
    vi.spyOn(api, "apiFetch").mockRejectedValue(new api.ApiError("Material not found", 404, "not_found", null));
    render(<MaterialSetupLoader materialId="m1" />);

    expect(await screen.findByRole("heading", { level: 1, name: "Material not found" })).toBeDefined();
  });
});
