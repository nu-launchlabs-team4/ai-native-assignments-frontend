import { afterEach, describe, expect, it } from "vitest";

import { MAX_QUOTE_CHARS } from "@/lib/constants";

import { rangeText, rangeTopic, readSelection, toPassage, topicIdOf } from "./selection";

function mount(html: string): HTMLElement {
  const container = document.createElement("main");
  container.innerHTML = html;
  document.body.append(container);
  return container;
}

function select(start: Node, end: Node = start): Selection {
  const range = document.createRange();
  range.setStartBefore(start);
  range.setEndAfter(end);
  // jsdom has no layout, so a range has no box of its own.
  range.getBoundingClientRect = () => ({ top: 100, bottom: 120, left: 40, right: 300 }) as DOMRect;
  const selection = document.getSelection()!;
  selection.removeAllRanges();
  selection.addRange(range);
  return selection;
}

const KATEX =
  '<span class="katex"><span class="katex-mathml"><math><semantics><mrow><mi>x</mi></mrow><annotation encoding="application/x-tex">\\bar{x}</annotation></semantics></math></span><span class="katex-html" aria-hidden="true">x̄</span></span>';

describe("toPassage", () => {
  it("tidies blank lines and trailing spaces", () => {
    expect(toPassage("  one  \n\n\n\ntwo \n", "t1")).toEqual({ text: "one\n\ntwo", topicId: "t1", clipped: false });
  });

  it("is null for nothing but spaces", () => {
    expect(toPassage(" \n ", null)).toBeNull();
  });

  it("keeps only what the tutor takes, and says so", () => {
    const passage = toPassage("a".repeat(MAX_QUOTE_CHARS + 50), null)!;
    expect(passage.text).toHaveLength(MAX_QUOTE_CHARS);
    expect(passage.clipped).toBe(true);
  });
});

describe("reading a selection", () => {
  afterEach(() => {
    document.getSelection()?.removeAllRanges();
    document.body.innerHTML = "";
  });

  it("reads math as its LaTeX, a line per paragraph, and the topic it's in", () => {
    const container = mount(
      `<section data-topic-id="t1"><p id="a">The mean is ${KATEX}.</p><ul><li id="b">Uses every value</li></ul></section>`,
    );
    const range = select(container.querySelector("#a")!, container.querySelector("#b")!).getRangeAt(0);

    expect(rangeText(range).trim()).toBe("The mean is $\\bar{x}$.\nUses every value");
    expect(rangeTopic(range)).toBe("t1");
  });

  it("gives the passage with where it is on screen", () => {
    const container = mount('<section data-topic-id="t2"><p id="a">Outliers pull the mean.</p></section>');
    const selection = select(container.querySelector("#a")!);

    expect(readSelection(container, selection)).toEqual({
      text: "Outliers pull the mean.",
      topicId: "t2",
      clipped: false,
      rect: { top: 100, bottom: 120, left: 40, right: 300 },
    });
  });

  it("has no topic when the passage spans two", () => {
    const container = mount(
      '<section data-topic-id="t1"><p id="a">One</p></section><section data-topic-id="t2"><p id="b">Two</p></section>',
    );
    const selection = select(container.querySelector("#a")!, container.querySelector("#b")!);

    expect(readSelection(container, selection)?.topicId).toBeNull();
  });

  it("ignores a selection outside the reader", () => {
    const container = mount("<p>Reader</p>");
    const elsewhere = mount('<p id="x">Chat</p>');

    expect(readSelection(container, select(elsewhere.querySelector("#x")!))).toBeNull();
    expect(readSelection(container, document.getSelection())).toBeNull();
  });

  it("finds a node's topic", () => {
    const container = mount('<section data-topic-id="t9"><p id="a">Text</p></section>');
    expect(topicIdOf(container.querySelector("#a")!.firstChild)).toBe("t9");
    expect(topicIdOf(null)).toBeNull();
  });
});
