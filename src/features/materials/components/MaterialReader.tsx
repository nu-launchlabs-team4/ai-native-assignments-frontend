"use client";

import Link from "next/link";
import { type DragEvent, type MouseEvent, useRef, useState } from "react";

import { AppearanceControl } from "@/components/AppearanceControl";
import { SidebarMenuButton } from "@/features/app-shell/components/SidebarMenuButton";
import type { MaterialOut } from "@/lib/api-types";
import { studentCourseRoute } from "@/lib/constants";

import type { StudentMaterialsClient } from "../materials-client";
import { type Passage, TOPIC_DRAG_TYPE, rangeText, rangeTopic, toPassage } from "../selection";
import { useTextSelection } from "../use-text-selection";
import { AskAiButton } from "./AskAiButton";
import { MaterialChatPanel } from "./MaterialChatPanel";
import { OpenPdfButton } from "./OpenPdfButton";
import { ReaderTopic } from "./ReaderTopic";

const LINK =
  "rounded-sm text-foreground underline-offset-4 hover:text-brand-text hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus";

interface MaterialReaderProps {
  material: MaterialOut;
  client: StudentMaterialsClient;
}

/**
 * A course material for students, full screen: the topics, the lecture itself, and the AI
 * tutor. Selecting any passage shows an Ask AI button beside it; the passage can also be dragged
 * into the tutor, or sent with "Ask about selection" from the keyboard.
 */
export function MaterialReader({ material, client }: MaterialReaderProps) {
  const contentRef = useRef<HTMLElement>(null);
  const composerRef = useRef<HTMLTextAreaElement>(null);
  const { passage: selected, clear } = useTextSelection(contentRef);
  const [passage, setPassage] = useState<Passage | null>(null);

  function ask(next: Passage) {
    setPassage(next);
    clear();
    // Focusing the box also scrolls the tutor into view when the panes are stacked on a phone.
    composerRef.current?.focus();
  }

  function onDragStart(event: DragEvent<HTMLElement>) {
    const range = document.getSelection()?.rangeCount ? document.getSelection()?.getRangeAt(0) : null;
    if (!range || range.collapsed) return;
    // The tidied text (math as LaTeX) goes in place of the browser's own, with the topic beside it.
    event.dataTransfer.setData("text/plain", rangeText(range));
    const topicId = rangeTopic(range);
    if (topicId) event.dataTransfer.setData(TOPIC_DRAG_TYPE, topicId);
  }

  // A topic dragged from the list would carry its link; the tutor takes the title instead.
  function onTopicDragStart(event: DragEvent<HTMLAnchorElement>, topic: { id: string; title: string }) {
    event.dataTransfer.clearData();
    event.dataTransfer.setData("text/plain", topic.title);
    event.dataTransfer.setData(TOPIC_DRAG_TYPE, topic.id);
  }

  // A plain #anchor would scroll every box around the topic, the page's frame too (it hid the
  // header). Only the lecture pane scrolls, or the page when the panes are stacked on a phone.
  function goToTopic(event: MouseEvent<HTMLAnchorElement>, topicId: string) {
    const pane = contentRef.current;
    const section = document.getElementById(`topic-${topicId}`);
    if (!pane || !section) return;
    event.preventDefault();
    const smooth = window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth";
    if (pane.scrollHeight > pane.clientHeight) {
      const top = section.getBoundingClientRect().top - pane.getBoundingClientRect().top + pane.scrollTop - 16;
      pane.scrollTo({ top, behavior: smooth });
    } else {
      section.scrollIntoView({ behavior: smooth, block: "start" });
    }
    section.querySelector<HTMLElement>("h2")?.focus({ preventScroll: true });
  }

  const topicName = (topicId: string) => {
    const topic = material.topics.find((item) => item.id === topicId);
    return topic ? `Topic ${topic.position}: ${topic.title}` : null;
  };
  const pdfLink = async (page?: number) => {
    const url = await client.pdfLink(material.id);
    return page ? `${url}#page=${page}` : url;
  };

  return (
    <div className="flex h-dvh flex-col overflow-hidden bg-background text-foreground">
      <header className="flex min-h-12 shrink-0 flex-wrap items-center gap-x-4 gap-y-2 border-b border-line bg-surface-muted px-3 py-2">
        <SidebarMenuButton />
        <Link href={studentCourseRoute(material.course_id)} className={`${LINK} text-callout text-muted`}>
          ← {material.course_title}
        </Link>
        <h1 className="mr-auto min-w-0 truncate font-serif text-headline">{material.title}</h1>
        <OpenPdfButton link={() => pdfLink()} size="small" />
        <AppearanceControl />
      </header>

      <div className="grid min-h-0 flex-1 auto-rows-max grid-cols-1 divide-y divide-line overflow-y-auto lg:grid-cols-[15rem_minmax(0,1fr)_24rem] lg:grid-rows-[minmax(0,1fr)] lg:divide-x lg:divide-y-0 lg:overflow-hidden">
        <nav aria-label="Topics" className="min-h-0 overflow-y-auto bg-surface-muted p-3">
          <p className="mb-2 px-2 text-caption font-semibold uppercase tracking-wide text-muted">Topics</p>
          <ol className="flex flex-col gap-0.5">
            {material.topics.map((topic) => (
              <li key={topic.id}>
                <a
                  href={`#topic-${topic.id}`}
                  onClick={(event) => goToTopic(event, topic.id)}
                  onDragStart={(event) => onTopicDragStart(event, topic)}
                  className="flex gap-2 rounded-md px-2 py-1.5 text-footnote text-foreground hover:bg-fill focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-focus pointer-coarse:py-3"
                >
                  <span aria-hidden="true" className="w-4 shrink-0 text-right font-semibold text-brand-text">
                    {topic.position}
                  </span>
                  <span>{topic.title}</span>
                </a>
              </li>
            ))}
          </ol>
        </nav>

        <main
          ref={contentRef}
          onDragStart={onDragStart}
          // Relative, so screen-reader-only labels (absolutely placed) stay inside the scrolling pane
          // instead of stretching the page.
          className="relative min-h-0 overflow-y-auto bg-surface"
        >
          <div className="mx-auto flex max-w-3xl flex-col gap-10 px-5 py-8 sm:px-10">
            <p className="text-callout text-muted">
              Select any passage and choose <strong className="font-semibold text-foreground">Ask AI</strong>, or drag
              it into the tutor.
            </p>
            {material.topics.map((topic) => (
              <ReaderTopic
                key={topic.id}
                topic={topic}
                pdfLink={pdfLink}
                onAskPractice={(question) => {
                  const next = toPassage(question, topic.id);
                  if (next) ask(next);
                }}
              />
            ))}
          </div>
        </main>

        <MaterialChatPanel
          materialId={material.id}
          client={client}
          passage={passage}
          onPassageChange={setPassage}
          topicName={topicName}
          textareaRef={composerRef}
          askSelection={{ available: selected !== null, onAsk: () => selected && ask(selected) }}
        />
      </div>

      {selected && <AskAiButton passage={selected} onAsk={() => ask(selected)} onDismiss={clear} />}
    </div>
  );
}
