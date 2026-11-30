import { splitSections } from "@/lib/markdown-sections";

import { RichText } from "./RichText";

interface SectionedTextProps {
  /** Markdown with `## ` sections, such as an assignment's instructions. */
  text: string;
  className?: string;
}

/**
 * Long formatted text as disclosure rows, one per `## ` section: the first starts open and the
 * rest closed, so the essentials show and the details wait (progressive disclosure). Text
 * without sections shows as it is. Uses native details and summary, so the keyboard and screen
 * readers already know how to open and close them.
 */
export function SectionedText({ text, className = "" }: SectionedTextProps) {
  const { intro, sections } = splitSections(text);
  if (sections.length === 0) {
    return <RichText text={text} className={className} />;
  }

  return (
    <div className={`flex flex-col ${className}`}>
      {intro && <RichText text={intro} className="pb-3" />}
      {sections.map((section, index) => (
        // Sections come from the text in order and never reorder, so the index is a stable key.
        <details key={index} open={index === 0} className="group border-t border-line first:border-t-0">
          <summary className="flex cursor-pointer list-none items-center gap-2 rounded py-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus [&::-webkit-details-marker]:hidden">
            <svg
              aria-hidden="true"
              viewBox="0 0 16 16"
              className="size-3.5 shrink-0 text-muted transition-transform group-open:rotate-90 motion-reduce:transition-none"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.75"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M6 3.5 10.5 8 6 12.5" />
            </svg>
            <h3 className="text-callout font-semibold text-foreground">{section.title}</h3>
          </summary>
          {section.body && <RichText text={section.body} className="pb-3 pl-5.5" />}
        </details>
      ))}
    </div>
  );
}
