import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { AskAiButton, askButtonPosition } from "./AskAiButton";

const RECT = { top: 100, bottom: 120, left: 40, right: 300 };

describe("AskAiButton", () => {
  it("sits just below the selection, or above it near the bottom of the screen", () => {
    expect(askButtonPosition(RECT, { width: 1200, height: 800 })).toEqual({ top: 128, left: 40 });
    expect(askButtonPosition({ ...RECT, top: 760, bottom: 780 }, { width: 1200, height: 800 })).toEqual({
      top: 716,
      left: 40,
    });
    // Never off the right edge.
    expect(askButtonPosition({ ...RECT, left: 1180 }, { width: 1200, height: 800 }).left).toBe(1088);
  });

  it("asks, keeps the selection when pressed, and goes away on Escape", () => {
    const onAsk = vi.fn();
    const onDismiss = vi.fn();
    render(<AskAiButton passage={{ text: "x", topicId: null, clipped: false, rect: RECT }} onAsk={onAsk} onDismiss={onDismiss} />);
    const button = screen.getByRole("button", { name: "Ask AI" });

    expect(fireEvent.mouseDown(button)).toBe(false); // the press is held back, so the selection stays
    fireEvent.click(button);
    fireEvent.keyDown(document, { key: "Escape" });

    expect(onAsk).toHaveBeenCalledOnce();
    expect(onDismiss).toHaveBeenCalledOnce();
  });
});
