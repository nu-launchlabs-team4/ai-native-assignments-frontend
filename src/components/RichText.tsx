import type { ComponentPropsWithoutRef } from "react";
import ReactMarkdown, { type Components, type Options } from "react-markdown";
import rehypeKatex from "rehype-katex";
import remarkBreaks from "remark-breaks";
import remarkGfm from "remark-gfm";
import remarkMath from "remark-math";

interface RichTextProps {
  /** Markdown, such as an assignment's instructions read from a PDF, or text a professor typed. */
  text: string;
  className?: string;
  /**
   * Render LaTeX between `$...$` (inline) and `$$...$$` (a block), as the AI tutor writes it.
   * Off by default: in an assignment's text, "$5" is a price. The page also needs KaTeX's
   * stylesheet (`katex/dist/katex.min.css`).
   */
  math?: boolean;
  /** More remark plugins, run after the built-in ones, such as the chat's question links. */
  plugins?: PluggableList;
  /** Replaces how some elements render, such as in-page links. */
  components?: Components;
}

const LINK =
  "text-accent underline underline-offset-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus";

/** A link in formatted text: it opens in a new tab, and says so to screen readers. */
export function ExternalLink({ children, ...props }: ComponentPropsWithoutRef<"a">) {
  return (
    <a target="_blank" rel="noopener noreferrer" className={LINK} {...props}>
      {children}{" "}
      <span className="sr-only">(opens in a new tab)</span>
    </a>
  );
}

// Each Markdown element in the app's type scale, so formatted text sits quietly in a panel.
const COMPONENTS: Components = {
  h1: (props) => <h3 className="mt-2 text-callout font-semibold text-foreground first:mt-0" {...props} />,
  h2: (props) => <h3 className="mt-2 text-callout font-semibold text-foreground first:mt-0" {...props} />,
  h3: (props) => <h4 className="mt-1 font-semibold text-foreground first:mt-0" {...props} />,
  h4: (props) => <h4 className="mt-1 font-semibold text-foreground first:mt-0" {...props} />,
  p: (props) => <p {...props} />,
  ul: (props) => <ul className="flex list-disc flex-col gap-1 pl-5" {...props} />,
  ol: (props) => <ol className="flex list-decimal flex-col gap-1 pl-5" {...props} />,
  strong: (props) => <strong className="font-semibold text-foreground" {...props} />,
  a: ExternalLink,
  pre: (props) => (
    <pre className="overflow-x-auto rounded-md bg-fill px-3 py-2 font-mono text-xs leading-5 text-foreground" {...props} />
  ),
  code: ({ className, ...props }: ComponentPropsWithoutRef<"code">) =>
    // Code inside a block keeps the block's look; inline code gets its own chip.
    className?.startsWith("language-") ? (
      <code className={className} {...props} />
    ) : (
      <code className="rounded bg-fill px-1 py-0.5 font-mono text-[0.85em] text-foreground" {...props} />
    ),
  table: (props) => (
    <div className="overflow-x-auto">
      <table className="w-full border-collapse text-left text-xs" {...props} />
    </div>
  ),
  th: (props) => <th className="border-b border-line px-2 py-1 font-semibold text-foreground" {...props} />,
  td: (props) => <td className="border-b border-line px-2 py-1 align-top" {...props} />,
};

export type PluggableList = NonNullable<Options["remarkPlugins"]>;

const TEXT_PLUGINS: PluggableList = [remarkGfm, remarkBreaks];
const MATH_PLUGINS: PluggableList = [...TEXT_PLUGINS, remarkMath];
// A typo in the LaTeX shows the source in the text color, not KaTeX's red (red is the brand,
// and errors elsewhere get an icon). KaTeX's defaults stay: no \href or other untrusted commands.
const KATEX: PluggableList = [[rehypeKatex, { throwOnError: false, errorColor: "currentColor" }]];

/**
 * Formatted text: headings, lists, numbered steps, code, tables and links (and math, when
 * `math` is on), from Markdown. Raw
 * HTML is dropped and links can't run scripts (react-markdown's safe defaults), and a single
 * line break shows as one, so text a professor typed reads as they typed it.
 */
export function RichText({ text, className = "", math = false, plugins = [], components }: RichTextProps) {
  return (
    // A wide equation scrolls sideways on its own instead of widening a narrow panel.
    <div
      className={`flex flex-col gap-3 break-words [&_.katex-display]:overflow-x-auto [&_.katex-display]:overflow-y-hidden [&_.katex-display]:py-1 ${className}`}
    >
      <ReactMarkdown
        remarkPlugins={[...(math ? MATH_PLUGINS : TEXT_PLUGINS), ...plugins]}
        rehypePlugins={math ? KATEX : undefined}
        components={components ? { ...COMPONENTS, ...components } : COMPONENTS}
        skipHtml
      >
        {text}
      </ReactMarkdown>
    </div>
  );
}
