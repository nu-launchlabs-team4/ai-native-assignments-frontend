"use client";

import { useId, useState } from "react";

import { ApiError } from "@/lib/api";
import { MAX_ASSIGNMENT_POINTS, MAX_ASSIGNMENT_TITLE_CHARS } from "@/lib/constants";
import { fromLocalInput, toLocalInput } from "@/lib/due-date";

import { assignmentClientFor } from "../assignment-client";
import { draftProblem, newQuestion } from "../questions";
import type { AssignmentSettings, SetupAssignment, SetupQuestion } from "../types";
import { AssignmentSettingsForm } from "./AssignmentSettingsForm";
import { DeleteAssignment } from "./DeleteAssignment";
import { PreviousAssignmentPicker } from "./PreviousAssignmentPicker";
import { QuestionReviewList } from "./QuestionReviewList";
import { type SetupAction, SetupActions } from "./SetupActions";
import { SetupTopBar } from "./SetupTopBar";

interface AssignmentSetupProps {
  initialAssignment: SetupAssignment;
}

const SAVED = "Draft saved.";
const PUBLISHED = "Published. Students in this course can now see it.";
const FALLBACK_ERROR = "Something went wrong. Your edits are still here, so try again.";

const FIELD_CLASS =
  "rounded-lg border border-field bg-surface px-3 py-2 text-body text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus";

/** A points field's value: a whole number in range, or null when it's empty. */
function pointsFrom(value: string): number | null {
  if (value.trim() === "") return null;
  const points = Math.round(Number(value));
  return Number.isFinite(points) ? Math.min(Math.max(points, 0), MAX_ASSIGNMENT_POINTS) : null;
}

/** The PDF line under the title. The backend stores a path, which means nothing to the professor. */
function pdfLine(sourcePdf: string | null): string | null {
  if (!sourcePdf) return null;
  return sourcePdf.includes("/") ? "PDF attached" : `From ${sourcePdf}`;
}

/**
 * The professor's setup page for one draft assignment. Holds every edit, so the title,
 * questions and settings are saved and published together. Drafts are created from the
 * professor's PDF before this page opens (see NewAssignment).
 */
export function AssignmentSetup({ initialAssignment }: AssignmentSetupProps) {
  const [assignment, setAssignment] = useState(initialAssignment);
  const [client] = useState(() => assignmentClientFor(initialAssignment));
  const [pending, setPending] = useState<SetupAction | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const titleId = useId();
  const dueId = useId();
  const pointsId = useId();
  const published = assignment.published_at !== null;

  function edit(change: (current: SetupAssignment) => SetupAssignment) {
    setAssignment(change);
    setNotice(null);
  }

  function updateQuestion(updated: SetupQuestion) {
    edit((current) => ({
      ...current,
      questions: current.questions.map((question) => (question.id === updated.id ? updated : question)),
    }));
  }

  function addQuestion() {
    edit((current) => ({ ...current, questions: [...current.questions, newQuestion(current.questions.length + 1)] }));
  }

  function removeQuestion(questionId: string) {
    edit((current) => ({
      ...current,
      questions: current.questions
        .filter((question) => question.id !== questionId)
        .map((question, index) => ({ ...question, position: index + 1 })),
    }));
  }

  function updateSettings(settings: AssignmentSettings) {
    edit((current) => ({ ...current, ...settings }));
  }

  function persist(): Promise<SetupAssignment> {
    return client.save(assignment);
  }

  async function run(action: SetupAction, call: () => Promise<SetupAssignment>, done: string) {
    setNotice(null);
    const problem = draftProblem(assignment);
    if (problem) {
      setError(problem);
      return;
    }
    setPending(action);
    setError(null);
    try {
      setAssignment(await call());
      setNotice(done);
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : FALLBACK_ERROR);
    } finally {
      setPending(null);
    }
  }

  // Publishing saves first, so the latest edits are what students see.
  const publish = () =>
    run(
      "publish",
      async () => {
        const saved = await persist();
        return client.publish(saved.id);
      },
      PUBLISHED,
    );

  const pdfText = pdfLine(assignment.source_pdf);

  return (
    <main className="mx-auto flex w-full max-w-7xl flex-1 flex-col gap-6 px-4 py-8 sm:px-8 sm:py-10">
      <SetupTopBar />

      <header className="flex flex-col gap-1">
        <p className="text-callout text-muted">{published ? "Published assignment" : "Set up assignment"}</p>
        <h1 className="text-large-title">{assignment.title.trim() || "Untitled assignment"}</h1>
        {pdfText && <p className="text-callout text-muted">{pdfText}</p>}
      </header>

      {/* Stays at the top while the professor scrolls a long question list, so Save and Publish
          are always one click away. A published assignment has no buttons, only its status. */}
      <div
        className={
          published
            ? ""
            : "sticky top-0 z-20 -mx-4 border-b border-line bg-background/95 px-4 py-3 backdrop-blur sm:-mx-8 sm:px-8"
        }
      >
        <SetupActions
          pending={pending}
          published={published}
          canPublish={assignment.questions.length > 0}
          notice={notice}
          error={error}
          onSave={() => run("save", persist, SAVED)}
          onPublish={publish}
        />
      </div>

      {/* A published assignment is read-only, and nothing changes mid-save. */}
      <fieldset disabled={published || pending !== null} className="m-0 min-w-0 border-0 p-0">
        {/* Wide screens: the questions, with the settings in a panel beside them that stays in view.
            Narrow screens: the settings come first, since they shape every question. */}
        <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_26rem] lg:items-start">
          <div className="flex flex-col gap-6 lg:col-start-1">
            <div className="flex flex-col gap-2">
              <label htmlFor={titleId} className="text-footnote font-semibold">
                Title
              </label>
              <input
                id={titleId}
                value={assignment.title}
                maxLength={MAX_ASSIGNMENT_TITLE_CHARS}
                onChange={(event) => edit((current) => ({ ...current, title: event.target.value }))}
                className={FIELD_CLASS}
              />
            </div>

            {/* Shown to students at the top of the assignment. Read from the PDF; both optional. */}
            <div className="flex flex-wrap gap-4">
              <div className="flex flex-col gap-2">
                <label htmlFor={dueId} className="text-footnote font-semibold">
                  Due date
                </label>
                <input
                  id={dueId}
                  type="datetime-local"
                  value={toLocalInput(assignment.due_at)}
                  onChange={(event) => edit((current) => ({ ...current, due_at: fromLocalInput(event.target.value) }))}
                  className={FIELD_CLASS}
                />
              </div>
              <div className="flex flex-col gap-2">
                <label htmlFor={pointsId} className="text-footnote font-semibold">
                  Points
                </label>
                <input
                  id={pointsId}
                  type="number"
                  inputMode="numeric"
                  min={0}
                  max={MAX_ASSIGNMENT_POINTS}
                  step={1}
                  value={assignment.points ?? ""}
                  onChange={(event) => edit((current) => ({ ...current, points: pointsFrom(event.target.value) }))}
                  className={`${FIELD_CLASS} w-28`}
                />
              </div>
            </div>
          </div>

          <section
            aria-labelledby="settings-heading"
            className="flex flex-col gap-4 rounded-xl border border-line bg-surface p-5 lg:sticky lg:top-24 lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:max-h-[calc(100dvh-8rem)] lg:overflow-y-auto"
          >
            <h2 id="settings-heading" className="text-title">
              Settings
            </h2>
            <AssignmentSettingsForm settings={assignment} onChange={updateSettings} />
            <PreviousAssignmentPicker
              client={client}
              courseId={assignment.course_id}
              assignmentId={assignment.id}
              value={assignment.previous_assignment_id}
              onChange={(previousAssignmentId) =>
                edit((current) => ({ ...current, previous_assignment_id: previousAssignmentId }))
              }
              disabled={published}
            />
          </section>

          <section aria-labelledby="questions-heading" className="flex flex-col gap-3 lg:col-start-1 lg:row-start-2">
            <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
              <h2 id="questions-heading" className="text-title">
                Questions
              </h2>
              <p className="text-callout text-muted">
                {assignment.questions.length} {assignment.questions.length === 1 ? "question" : "questions"}
              </p>
            </div>
            {!published && (
              <p className="text-callout text-muted">
                Check the order, the text and each question&apos;s answer type before you publish.
              </p>
            )}
            <QuestionReviewList
              questions={assignment.questions}
              onQuestionChange={updateQuestion}
              onAddQuestion={addQuestion}
              onRemoveQuestion={removeQuestion}
              readOnly={published}
            />
          </section>
        </div>
      </fieldset>

      {/* Outside the fieldset: a published assignment is read-only, but it can still be deleted. */}
      <DeleteAssignment
        client={client}
        assignmentId={assignment.id}
        title={assignment.title}
        disabled={pending !== null}
      />
    </main>
  );
}
