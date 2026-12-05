# CLAUDE.md

@AGENTS.md

## Project

Frontend for **AI-Native Assignments**. Professors turn programming assignments into a five-step flow: attempt, feedback, evaluate, revise, explain. Students work through the steps with an AI tutor that helps without giving away the answer. Professors then review each student's reasoning trail.

The backend lives in [`nu-launchlabs-team4/ai-native-assignments-backend`](https://github.com/nu-launchlabs-team4/ai-native-assignments-backend) and runs locally on http://localhost:8010.

## Stack

- Next.js 16 (App Router, Turbopack, **Cache Components** on), React 19, TypeScript (strict), Tailwind CSS 4, ESLint
- Node 24 (`.nvmrc`)
- npm, or Docker Compose (service `web`) on http://localhost:3000

Next.js 16 differs from older versions. For example, `middleware.ts` is now `proxy.ts`, and reading request data outside `<Suspense>` is a build error. Check `node_modules/next/dist/docs/` before using an API you're unsure about.

## Layout

```
src/
  app/
    layout.tsx, page.tsx   root layout; page.tsx renders the landing page
    login/, signup/, forgot-password/, reset-password/
                           the auth pages (the forms live in features/auth)
    (shell)/               signed-in pages with the sidebar (AppShell): student/, professor/ and profile/
    student/assignments/[assignmentId]/
                           the five-step workspace: page.tsx, error.tsx, not-found.tsx
    status/page.tsx        calls /api/health and shows API and database status
  features/
    app-shell/             AppShell (sidebar, phone menu, the /auth/me session check), ShellNav,
                           SidebarMenuButton (the same menu as a panel on full-screen pages),
                           nav-items.ts (menu per role), current-user.tsx (useCurrentUser)
    profile/               ProfileView: account, password reset link, appearance, log out
    auth/                  LoginForm, SignupForm, ForgotPasswordForm, ResetPasswordForm, LogoutButton,
                           auth-client.ts (the /auth calls), validation.ts,
                           next-path.ts (safe ?next= redirects)
    professor-dashboard/   ProfessorDashboard (/professor, a wide ShellPage), loaded in the browser, in tabs kept in
                           ?tab= (use-dashboard-tab.ts): Overview (attention, timeline, a CourseRow per course), Assignments (AssignmentTimeline: every
                           assignment by due date with SubmissionProgress; timeline.ts groups them; draft -> setup,
                           published -> submissions), Courses (a CourseCard per course: counts, next due, join code;
                           NewCourseForm) and Needs attention
    materials/             course materials: a lecture PDF read into topics with practice questions.
                           CourseMaterials (/professor/courses/[courseId]/materials: upload + list) and
                           MaterialSetup (/professor/materials/[materialId]: reading progress, polled every 3 s,
                           Try again, then TopicEditor per topic with Edit / Preview, PracticeEditor, Save,
                           Publish, Open original PDF, Delete). Students: "Your courses" on the home page,
                           /student/courses/[courseId] (published materials) and MaterialReader
                           (/student/materials/[materialId]: topics | the lecture with "Check yourself" practice |
                           MaterialChatPanel). Selecting text shows a floating AskAiButton (use-text-selection.ts);
                           a selection can also be dragged into the tutor, or sent with "Ask about selection".
                           selection.ts reads a passage (math as LaTeX) and its topic (data-topic-id).
                           materials-client.ts (materialsClient, studentMaterialsClient), materials.ts (drafts,
                           checks, progress text)
    landing/               the public landing page (Northeastern black, white and red): header, hero,
                           StepStrip, two RoleCard links, footer
    workspace/             the student workspace feature
      components/          WorkspaceLoader (starts the submission), Workspace, WorkspaceShell,
                           AssignmentPanel + QuestionList + the step's panel (FinishAttemptPanel + ConfidenceRating,
                           WaitingForFeedback while the tutor's first feedback is written, EvaluationPanel or
                           StartRevisionPanel when the professor turned Evaluate off, FinishRevisionPanel with why each
                           changed answer changed, ExplainStepNote), WellDoneDialog after the final submit,
                           InterviewPanel / SubmittedSummary (step 5, in place of the AI tutor),
                           AnswerPanel + AnswerEditor (CodeEditor | TextAnswer | MathAnswer),
                           StepStepper, StatusBar, ... (+ *.test.tsx)
      use-answers.ts       the answers through the steps: autosave of changed answers every 30 s in the
      interview.ts         step 5: the AI use declaration sentence, and the interview draft kept in localStorage
                           attempt and the revision, submitting the attempt, the evaluation and the revision
      submission-client.ts SubmissionClient: the real /submissions API, or the mock for the demo id
      mock-submission-client.ts  in-browser stand-in with the backend's rules, used only for "sample-1"
      map-submission.ts    SubmissionOut -> what the panes show (paragraphs, file names, answers)
      types.ts             WorkspaceAssignment, WorkspaceQuestion (code | text | math | link | file | graph | code_project)
      mock-assignment.ts   the demo assignment, in the backend's AssignmentOut shape
  components/              UI shared across features (PagePlaceholder, HealthStatus, AppearanceControl, ProductMark)
    ui/                    small building blocks used everywhere (Button, SegmentedControl, TabBar, Panel)
  lib/
    api.ts                 apiFetch: the only way to call the backend
    api-schema.ts          GENERATED from openapi.json by `npm run api-types`. Never edit it by hand.
    api-types.ts           QuestionOut, AssignmentOut, SubmissionOut, ...: the generated schemas under the names the app uses
    constants.ts           enums mirrored from the backend (AnswerType is new, see backend #6), plus ROUTES, API_PATHS,
                           SESSION_COOKIES and THEME_STORAGE_KEY
    theme.ts               useTheme and setTheme (client only)
    theme-init.ts          the pre-paint theme script used by the root layout
    env.ts                 reads and checks NEXT_PUBLIC_API_URL
  proxy.ts                 redirects to /login when there is no session cookie on /student or /professor
```

## How it talks to the backend

- **The frontend never talks to Supabase.** There are no Supabase packages or keys here. Only the backend talks to Supabase.
- **All data and auth go through the backend.** The browser calls `/api/*` on the frontend's own origin, and `next.config.ts` rewrites it to `NEXT_PUBLIC_API_URL`. The calls are same-origin, so there's no CORS, and the backend's cookies are first-party.
- **Sessions live in httpOnly cookies** set by the backend's `/auth/*` endpoints (backend #4). The frontend never reads, stores or verifies tokens. `apiFetch` sends `credentials: "include"`. When a call gets 401 (the access cookie lasts an hour), `apiFetch` calls `/auth/refresh` once and retries, so people stay logged in while they work.
- **Roles come from the backend.** Sign-up has no role choice: the backend makes professors from its `PROFESSOR_EMAILS` allowlist. After log-in, `homeRouteFor(role)` picks the landing page.
- `src/proxy.ts` only checks whether a session cookie exists, so it can redirect quickly. The backend does the real session and role check on every request.
- Backend errors have the shape `{"error": {"code", "message", "request_id"}}`. `apiFetch` turns them into a typed `ApiError` with friendly messages for 401, 403 and 429.
- `lib/constants.ts` mirrors `app/core/constants.py` in the backend. Change both together.
- **API types are generated.** `openapi.json` (repo root) is a checked-in copy of the backend's schema, and `src/lib/api-schema.ts` is generated from it. When the backend's schemas change, run `npm run api-types:pull` with the backend running, then `npm run api-types`, and commit both files. CI fails if `api-schema.ts` doesn't match `openapi.json`, and `tsc` then points at every page a renamed field breaks.

## Commands

```bash
npm run dev            # http://localhost:3000 (or: docker compose up --build)
npm run lint
npm run typecheck      # next typegen, then tsc --noEmit
npm test               # Vitest + React Testing Library
npm run api-types      # regenerate src/lib/api-schema.ts from openapi.json (api-types:pull refreshes openapi.json from the backend)
npm run build
```

## Skills

Team skills live in `.claude/skills/`. Use the one that matches the task.

| Skill | When it applies |
|---|---|
| `setup-project` | A teammate is setting up the frontend for the first time, or local setup breaks (port busy, missing env, `/status` unreachable). |
| `clean-code` | Writing or changing any TypeScript or TSX. |
| `git-workflow` | Creating a branch, committing, or opening or merging a PR. |
| `new-page` | Adding or changing a page or route under `src/app`. |
| `api-calls` | Any code that calls the backend, handles auth or sessions, or shows API errors. |
| `review-pr` | Reviewing a teammate's pull request. |
| `ship-pr` | Only when someone types `/ship-pr`. It checks, commits, pushes and opens the PR. |

## Rules

- Branch names follow `type/issue-number-short-name`, where `type` is `feature`, `fix`, `chore` or `docs`. For example, `feature/5-workspace-layout`. Never commit to `main`. See the `git-workflow` skill.
- Use strict TypeScript with no `any`.
- **Feature folders:** UI for one feature lives in `src/features/<feature>/` (`components/`, `types.ts`, and helpers). UI shared by several features goes in `src/components/`, and small building blocks go in `src/components/ui/`. Pages in `src/app` stay thin: read params, load data, and render a feature component.
- Keep components small, each doing one thing. Pass data in through props. A layout component takes slots (`ReactNode` props) instead of importing its children.
- Every component with logic or states gets a colocated `*.test.tsx` using React Testing Library. Query by role and label, the way a user finds things. Mock Monaco and other browser-only libraries.
- Use Server Components by default, and `"use client"` only when needed.
- Every backend call goes through `src/lib/api.ts`. Never use raw `fetch` to the backend, and never call Supabase.
- Shared values come from `src/lib/constants.ts`. No magic strings.
- **Design follows Apple's Human Interface Guidelines** (issue #36). Style with Tailwind, no inline style objects, and use the **design tokens** from `src/app/globals.css` instead of picking colors by hand:
  - Colors: `bg-background`, `bg-surface` (content), `bg-surface-muted` (bars, sidebars), `text-foreground`, `text-muted` (secondary text), `border-line` (separators only), `border-field` (text fields and controls), `bg-accent` / `text-accent-foreground` (the main action), `bg-accent-soft` (tinted), `bg-fill` / `bg-fill-selected` (control tracks such as the segmented control, visible on both the page and a card), `text-success` / `text-warning` / `text-danger`, and `outline-focus` for every keyboard focus ring (black in light, white in dark). The palette is Northeastern's: the main action is black (white in dark), grays are plain, and red #C8102E (`bg-brand` with `text-brand-foreground`, or `text-brand-text` / `border-brand-text` for red text and borders, which is lighter in dark so it stays readable) marks brand moments: the current step, step numbers, the selected question and link hover. Links are `text-foreground underline underline-offset-4 hover:text-brand-text`. Because red is also the brand, show errors with `ErrorMessage` (`src/components/ui`), which adds a warning icon, never red text alone. Every text pairing meets 4.5:1 in light and dark, and the comments in `globals.css` give the ratios.
  - Type: the **IBM Plex** family from `src/lib/fonts.ts`: Plex Sans for text (`font-sans`, the default), Plex Serif for titles (`font-serif`, which every `h1` uses), and Plex Mono for code (`font-mono`, and the Monaco editor). next/font self-hosts them, so there are no requests to Google. Sizes come from the scale `text-large-title`, `text-title`, `text-headline`, `text-body`, `text-callout`, `text-footnote` and `text-caption` (12 px, the minimum).
  - Controls: use `Button` (`filled` for the one main action, `tinted`, `plain`) and `SegmentedControl` from `src/components/ui`. They include a press state and 44 px touch targets (`pointer-coarse:`). A custom control needs both.
  - Motion stays brief and optional: guard repeating animations with `motion-safe:`.
- **Appearance:** follows the device's light or dark setting by default (Apple's rule). `AppearanceControl` (System, Light, Dark) lets people override it, and the choice is remembered in localStorage. Dark mode is the `.dark` class on `<html>`, set before paint by `theme-init.ts`. Modules that use React hooks stay out of Server Components (that's why `theme-init.ts` is separate from `theme.ts`).
- **Rubrics:** a question can have the professor's rubric (criteria with points), edited in `RubricEditor` on the setup page and shown to students as "What's graded" (`RubricList`). When the assignment's `rubric_points_visible` is false, the backend sends students the criteria with `points: null`. Never show a score to a student.
- **Running tests:** when the assignment's `test_runs_enabled` is on, a Java or Python code project shows **Run tests** (`TestRunPanel`). The workspace saves first, then calls `POST /submissions/{id}/test-runs`; the backend runs the project in a sandbox and returns each test's outcome and the output. Each run is context for the professor, never a score.
- **Assignments are lists of questions**, each with an `AnswerType`: `code` (Monaco), `text` (written), `math` (MathLive, stored as LaTeX lines) `link` (labelled URLs such as a deployed app and its repository, stored as a JSON object of label to URL; see `features/workspace/links.ts`, which mirrors the backend's rules) or `file` (PDF, PNG or JPEG files with captions, uploaded first through `SubmissionClient.uploadAnswerFile`, then listed in the answer as JSON; see `features/workspace/files.ts`; open them only through `getFileLink`'s short-lived links) or `graph` (a directed graph of named nodes and arrows, built with buttons and fields so it works by keyboard and drawn by `GraphDrawing`; see `features/workspace/graph.ts`) or `code_project` (several files as a JSON object of path to code, with the professor's starter files, some read-only; see `features/workspace/project.ts`, which mirrors the backend's path rules). Every answer is still one string per question. The PDF parser detects the type, and the professor can correct it. Add a new answer type in `AnswerType`, the `WorkspaceQuestion` union, `AnswerEditor`, `isAnswered` and the setup page's `QuestionEditor`. TypeScript then flags every switch that misses it.
- Write accessible markup: labels on inputs, buttons not divs, alt text and visible keyboard focus.
- Comment why, not what. Exported functions in `src/lib` get JSDoc. Use `TODO(name):` with an issue number.
- Don't leave dead or commented-out code.
- Never commit secrets or any `.env*` file except `.env.example`, and never print `.env.local`. This repo is public, and `NEXT_PUBLIC_` values ship to every browser.
- Keep PRs small, with one issue each.
