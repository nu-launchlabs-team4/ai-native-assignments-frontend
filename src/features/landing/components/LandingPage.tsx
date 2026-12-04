import Link from "next/link";

import { buttonClassName } from "@/components/ui/Button";
import { ROUTES } from "@/lib/constants";

import { CONTAINER_CLASS, FOCUS_CLASS } from "../styles";
import { HeroPreview } from "./HeroPreview";
import { GraduationCapIcon, PersonIcon } from "./icons";
import { LandingHeader } from "./LandingHeader";
import { Principles } from "./Principles";
import { RoleCard } from "./RoleCard";
import { StepStrip } from "./StepStrip";

const ROLES = [
  {
    href: ROUTES.STUDENT,
    title: "Student",
    description: "Work through an assignment in five steps.",
    action: "Continue as student",
    icon: <GraduationCapIcon />,
    points: [
      "See what's due next and pick up where you left off",
      "Ask the tutor anytime after your attempt",
      "Learn to check feedback, not just accept it",
    ],
  },
  {
    href: ROUTES.PROFESSOR,
    title: "Professor",
    description: "Set up assignments and review submissions.",
    action: "Continue as professor",
    icon: <PersonIcon />,
    points: [
      "Turn an assignment PDF into questions in minutes",
      "Choose how much the AI may help",
      "Read each student's reasoning, step by step",
    ],
  },
] as const;

/** The public landing page, in Northeastern's black, white and red. */
export function LandingPage() {
  return (
    <div className="flex flex-1 flex-col bg-surface text-foreground">
      <LandingHeader />

      <main className={`${CONTAINER_CLASS} flex flex-1 flex-col gap-16 py-12 sm:gap-24 sm:py-20`}>
        <div className="grid items-center gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,28rem)] lg:gap-16">
          <div className="flex flex-col gap-6">
            <h1 className="text-display tracking-tight">
              <span className="block">Show your work.</span>
              <span className="block">Sharpen your thinking.</span>
            </h1>
            <p className="max-w-xl text-title font-normal text-muted">
              Work through assignments with an AI tutor that gives feedback without giving away the answer.
            </p>
            <div className="flex flex-wrap gap-3">
              <Link href={ROUTES.SIGNUP} className={buttonClassName({ variant: "filled", className: "h-11 px-5" })}>
                Get started
              </Link>
              <Link href={ROUTES.LOGIN} className={buttonClassName({ variant: "tinted", className: "h-11 px-5" })}>
                I have an account
              </Link>
            </div>
          </div>
          <HeroPreview />
        </div>

        <StepStrip />

        <Principles />

        <nav aria-labelledby="landing-roles" className="flex flex-col gap-6">
          <h2 id="landing-roles" className="font-serif text-large-title">
            Choose your role
          </h2>
          <ul className="grid gap-4 sm:grid-cols-2 sm:gap-6">
            {ROLES.map((role) => (
              <li key={role.href}>
                <RoleCard {...role} />
              </li>
            ))}
          </ul>
        </nav>
      </main>

      <footer className="border-t border-line">
        <div className={`${CONTAINER_CLASS} py-6`}>
          <Link
            href={ROUTES.STATUS}
            className={`text-footnote text-muted underline underline-offset-4 hover:text-brand-text ${FOCUS_CLASS}`}
          >
            System status
          </Link>
        </div>
      </footer>
    </div>
  );
}
