import type { Components } from "react-markdown";

import { RichText } from "@/components/RichText";
import { Button } from "@/components/ui/Button";
import type { TopicOut } from "@/lib/api-types";

import { pageRange } from "../materials";
import { OpenPdfButton } from "./OpenPdfButton";

// Reading-sized type: a lecture is read at length, so headings and code are larger than in a panel.
const READER: Components = {
  h1: (props) => <h3 className="mt-3 text-headline text-foreground first:mt-0" {...props} />,
  h2: (props) => <h3 className="mt-3 text-headline text-foreground first:mt-0" {...props} />,
  h3: (props) => <h3 className="mt-3 text-headline text-foreground first:mt-0" {...props} />,
  h4: (props) => <h4 className="mt-2 text-callout font-semibold text-foreground first:mt-0" {...props} />,
  pre: (props) => (
    <pre className="overflow-x-auto rounded-md bg-fill px-4 py-3 font-mono text-footnote leading-6 text-foreground" {...props} />
  ),
  table: (props) => (
    <div className="overflow-x-auto">
      <table className="w-full border-collapse text-left text-footnote" {...props} />
    </div>
  ),
};

interface ReaderTopicProps {
  topic: TopicOut;
  /** A link to the original PDF, opened at the topic's first page. */
  pdfLink: (page: number) => Promise<string>;
  /** Ask the tutor about a practice question. */
  onAskPractice: (question: string) => void;
}

/**
 * One topic in the reader: its text, its pages in the PDF and questions to check yourself with.
 * `data-topic-id` (TOPIC_ATTRIBUTE in selection.ts) tells a selection which topic it came from.
 */
export function ReaderTopic({ topic, pdfLink, onAskPractice }: ReaderTopicProps) {
  const headingId = `topic-${topic.id}-heading`;
  const pages = pageRange(topic);
  const firstPage = topic.page_start;

  return (
    <section
      id={`topic-${topic.id}`}
      aria-labelledby={headingId}
      data-topic-id={topic.id}
      className="flex scroll-mt-4 flex-col gap-4 border-b border-line pb-10 last:border-b-0"
    >
      <div className="flex flex-col gap-1">
        <p className="text-caption font-semibold uppercase tracking-wide text-brand-text">Topic {topic.position}</p>
        <h2 id={headingId} tabIndex={-1} className="font-serif text-title focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus">
          {topic.title}
        </h2>
        {pages && firstPage !== null && (
          <div className="flex flex-wrap items-center gap-2 text-footnote text-muted">
            <span>{pages}</span>
            <OpenPdfButton
              link={() => pdfLink(firstPage)}
              label={`Open ${pages.toLowerCase()} in the PDF`}
              variant="plain"
              size="small"
            />
          </div>
        )}
      </div>

      <RichText text={topic.content} math components={READER} className="text-body leading-7" />

      {topic.practice.length > 0 && (
        <div className="flex flex-col gap-3 rounded-xl border border-line bg-surface-muted p-4">
          <h3 className="text-headline">Check yourself</h3>
          <ol className="flex flex-col gap-3">
            {topic.practice.map((entry, index) => (
              <li key={index} className="flex flex-col gap-2">
                <div className="flex gap-2">
                  <span aria-hidden="true" className="font-semibold text-muted">
                    {index + 1}.
                  </span>
                  <RichText text={entry.question} math className="text-callout" />
                </div>
                <div className="flex flex-wrap items-start gap-2 pl-5">
                  <details className="group min-w-0 flex-1">
                    <summary className="cursor-pointer rounded-sm text-footnote font-medium text-foreground underline-offset-4 hover:text-brand-text hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus pointer-coarse:py-3">
                      <span className="group-open:hidden">Show answer</span>
                      <span className="hidden group-open:inline">Hide answer</span>
                    </summary>
                    <div className="mt-2 rounded-lg bg-surface px-3 py-2">
                      <RichText text={entry.answer} math className="text-callout" />
                    </div>
                  </details>
                  <Button variant="plain" size="small" onClick={() => onAskPractice(entry.question)}>
                    Ask AI about this
                    <span className="sr-only">{` (practice question ${index + 1})`}</span>
                  </Button>
                </div>
              </li>
            ))}
          </ol>
        </div>
      )}
    </section>
  );
}
