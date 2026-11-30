import { type ComponentPropsWithoutRef, useMemo } from "react";
import type { Components } from "react-markdown";

import { ExternalLink, RichText } from "@/components/RichText";

import { questionFromHref, remarkQuestionLinks } from "../question-mentions";

/** What the chat needs to link "Question N" in the tutor's replies to the question itself. */
export interface QuestionLinks {
  count: number;
  /** Opens question `number` (1-based) in the workspace. */
  onOpen: (number: number) => void;
}

interface TutorReplyProps {
  content: string;
  questionLinks?: QuestionLinks;
}

const QUESTION_LINK =
  "rounded-sm font-semibold text-foreground underline underline-offset-2 hover:text-brand-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus";

/** One tutor reply: formatted text and math, with each question it names as a button to open it. */
export function TutorReply({ content, questionLinks }: TutorReplyProps) {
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

  return <RichText text={content} math plugins={plugins} components={components} />;
}
