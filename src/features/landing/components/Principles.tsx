import { FOCUS_CLASS } from "../styles";

const PRINCIPLES = [
  {
    title: "Help, not answers",
    text: "The tutor explains, asks questions and points to what to check. It never writes the solution.",
  },
  {
    title: "Reasoning you can see",
    text: "Professors read each student's trail: the first attempt, the AI's feedback, what changed and why.",
  },
  {
    title: "Context, not policing",
    text: "No cheating scores. Pastes and tab switches are context for a conversation, never a verdict.",
  },
] as const;

const PAPER_URL = "https://papers.ssrn.com/abstract=4895486";

/** What the product stands for, and the research behind the guardrails. */
export function Principles() {
  return (
    <section aria-labelledby="landing-principles" className="flex flex-col gap-6">
      <h2 id="landing-principles" className="font-serif text-large-title">
        Built so AI helps learning
      </h2>
      <ul className="grid gap-6 sm:grid-cols-3">
        {PRINCIPLES.map((principle) => (
          <li key={principle.title} className="flex flex-col gap-2 border-t-2 border-brand pt-4">
            <span className="text-headline text-foreground">{principle.title}</span>
            <span className="text-body text-muted">{principle.text}</span>
          </li>
        ))}
      </ul>
      <p className="max-w-3xl rounded-2xl bg-brand-soft px-6 py-5 text-body text-foreground">
        <span className="font-semibold">Why guardrails matter.</span> In a field study of nearly 1,000 students, those
        who practiced with unrestricted ChatGPT did 17% worse on the exam once it was taken away. A tutor with
        guardrails largely avoided that harm.{" "}
        <a
          href={PAPER_URL}
          target="_blank"
          rel="noopener noreferrer"
          className={`whitespace-nowrap font-medium underline underline-offset-4 hover:text-brand-text ${FOCUS_CLASS}`}
        >
          Bastani et al., PNAS 2025
          <span className="sr-only"> (opens in a new tab)</span>
        </a>
      </p>
    </section>
  );
}
