import { type ComponentPropsWithoutRef, useMemo } from "react";
import type { Components } from "react-markdown";

import { ExternalLink, RichText } from "@/components/RichText";

import { linesLabel, locationKey } from "../feedback-locations";
import { questionFromHref, remarkQuestionLinks } from "../question-mentions";
import type { FeedbackLocation } from "../types";

/** What the chat needs to link "Question N" in the tutor's replies to the question itself. */
export interface QuestionLinks {
  count: number;
  /** Opens question `number` (1-based) in the workspace. */
  onOpen: (number: number) => void;
  /** A question's number from its id, for naming where a location is. */
  numberOf?: (questionId: string) => number | null;
  /** Opens a location's question and scrolls the editor to its lines. */
  onOpenLocation?: (location: FeedbackLocation) => void;
}

interface TutorReplyProps {
  content: string;
  /** Where in the student's code this reply points (backend #85). */
  locations?: readonly FeedbackLocation[];
  questionLinks?: QuestionLinks;
}

const QUESTION_LINK =
  "rounded-sm font-semibold text-foreground underline underline-offset-2 hover:text-brand-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus";

/** One tutor reply: formatted text and math, with each question it names as a button to open it. */
export function TutorReply({ content, locations = [], questionLinks }: TutorReplyProps) {
  const count = questionLinks?.count ?? 0;
  const onOpen = questionLinks?.onOpen;

  const plugins = useMemo(() => (count > 0 ? [remarkQuestionLinks(count)] : []), [count]);
  const components = useMemo<Components | undefined>(() => {
    if (!onOpen) return undefined;
    return {
      a: ({ href, children, ...props }: ComponentPropsWithoutRef<"a">) => {
        const number = questionFromHref(href);
        if (number === null) {
          return (
            <ExternalLink href={href} {...props}>
              {children}
            </ExternalLink>
          );
        }
        // Opening a question is an action in this page, so a button, named for where it goes.
        return (
          <button
            type="button"
            onClick={() => onOpen(number)}
            aria-label={`Open question ${number}`}
            className={QUESTION_LINK}
          >
            {children}
          </button>
        );
      },
    };
  }, [onOpen]);

  const { numberOf, onOpenLocation } = questionLinks ?? {};
  const places = onOpenLocation && numberOf ? locations.filter((location) => numberOf(location.question_id) !== null) : [];

  return (
    <>
      <RichText text={content} math plugins={plugins} components={components} />
      {places.length > 0 && onOpenLocation && numberOf && (
        <ul aria-label="Where this points in your code" className="mt-2 flex flex-wrap gap-1.5">
          {places.map((location) => {
            const place = `Question ${numberOf(location.question_id)}, ${linesLabel(location)}`;
            return (
              <li key={locationKey(location)}>
                <button
                  type="button"
                  onClick={() => onOpenLocation(location)}
                  aria-label={`Show ${place} in the editor`}
                  className="flex items-center gap-1.5 rounded-full bg-fill px-2 py-0.5 text-xs text-foreground hover:bg-fill-selected focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus pointer-coarse:min-h-11"
                >
                  <span aria-hidden="true" className="h-3 w-1 rounded-full bg-warning" />
                  {place}
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}
