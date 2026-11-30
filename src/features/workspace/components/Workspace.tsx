"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import { AppearanceControl } from "@/components/AppearanceControl";
import { type Segment, SegmentedControl } from "@/components/ui/SegmentedControl";
import { SidebarMenuButton } from "@/features/app-shell/components/SidebarMenuButton";
import { ChatPanel } from "@/features/chat/components/ChatPanel";
import type { SubmissionOut } from "@/lib/api-types";
import { Step, SubmissionStatus } from "@/lib/constants";

import type { ActivityClient } from "../activity-client";
import { attemptAnswers, isAnswered, showsRevision, toWorkspaceAssignment } from "../map-submission";
import type { SubmissionClient } from "../submission-client";
import { useActivityTracking } from "../use-activity-tracking";
import { useAnswers } from "../use-answers";
import { ActivityNotice } from "./ActivityNotice";
import { AnswerPanel } from "./AnswerPanel";
import { AssignmentPanel } from "./AssignmentPanel";
import { EvaluationPanel } from "./EvaluationPanel";
import { ExplainStepNote } from "./ExplainStepNote";
import { FINISH_ATTEMPT_ID, FinishAttemptPanel } from "./FinishAttemptPanel";
import { FinishRevisionPanel } from "./FinishRevisionPanel";
import { InterviewPanel } from "./InterviewPanel";
import { PauseButton } from "./PauseButton";
import { isResuming, ResumeBanner } from "./ResumeBanner";
import { StartedFromNote } from "./StartedFromNote";
import { StatusBar } from "./StatusBar";
import { StepStepper } from "./StepStepper";
import { SubmittedSummary } from "./SubmittedSummary";
import { WorkspaceShell, type WorkspaceShellHandle } from "./WorkspaceShell";

type Version = "revision" | "attempt";

// Tailwind's lg breakpoint, where the three panes sit side by side.
const WIDE_SCREEN = "(min-width: 64rem)";

const VERSIONS: readonly Segment<Version>[] = [
  { value: "revision", label: "Revision" },
  { value: "attempt", label: "Original attempt" },
];

interface WorkspaceProps {
  client: SubmissionClient;
  activityClient: ActivityClient;
  initialSubmission: SubmissionOut;
}

/**
 * The student's workspace for one submission: the questions, an editor per question,
 * the AI tutor, and the panel for the current step (attempt, evaluate or revise).
 */
export function Workspace({ client, activityClient, initialSubmission }: WorkspaceProps) {
  const work = useAnswers(client, initialSubmission);
  const { submission, answers } = work;
  const assignment = useMemo(() => toWorkspaceAssignment(submission), [submission]);
  const originalAnswers = useMemo(() => attemptAnswers(submission), [submission]);
  const [selectedQuestionId, setSelectedQuestionId] = useState(assignment.questions[0].id);
  const [version, setVersion] = useState<Version>("revision");
  const submissionId = submission.id;
  const loadInterviewQuestions = useCallback(() => client.getInterviewQuestions(submissionId), [client, submissionId]);
  const loadChatHistory = useCallback(() => client.getChatHistory(submissionId), [client, submissionId]);
  const shell = useRef<WorkspaceShellHandle>(null);
  // The questions the tutor's latest feedback names, by number (1-based).
  const [mentioned, setMentioned] = useState<number[]>([]);
  const fileActions = useMemo(
    () => ({
      upload: (questionId: string, file: File) => client.uploadAnswerFile(submissionId, questionId, file),
      link: (path: string) => client.getFileLink(submissionId, path),
    }),
    [client, submissionId],
  );
  const { saveNow } = work;
  const testActions = useMemo(
    () => ({
      // The sandbox runs the saved project, so unsaved edits are saved first.
      run: async (questionId: string) => {
        if (!(await saveNow())) throw new Error("Your changes couldn't be saved, so the tests didn't run. Try again.");
        return client.runTests(submissionId, questionId);
      },
      latest: async (questionId: string) =>
        (await client.listTestRuns(submissionId)).find((run) => run.question_id === questionId) ?? null,
    }),
    [client, submissionId, saveNow],
  );
  const [showActivityNotice, setShowActivityNotice] = useState(true);
  const [showStartedFrom, setShowStartedFrom] = useState(true);

  const step = submission.current_step;
  const isAttemptStep = step === Step.ATTEMPT;
  const isSubmitted = submission.status === SubmissionStatus.SUBMITTED;
  const hasRevision = showsRevision(step);
  const showingAttempt = hasRevision && version === "attempt";
  const isEditable = (step === Step.ATTEMPT || step === Step.REVISE) && !showingAttempt;

  const answeredIds = useMemo(
    () =>
      new Set(
        assignment.questions
          .filter((question) => isAnswered(question, answers[question.id]))
          .map((question) => question.id),
      ),
    [answers, assignment.questions],
  );

  const [showResumeBanner, setShowResumeBanner] = useState(false);
  const resuming = isResuming(submission, answeredIds.size);
  // Next keeps a visited page alive and shows it again on return, so check for work in
  // progress each time the workspace is shown (when this effect runs), not on every edit.
  const resumingRef = useRef(resuming);
  useEffect(() => {
    resumingRef.current = resuming;
  }, [resuming]);
  useEffect(() => {
    setShowResumeBanner(resumingRef.current);
  }, []);

  const questionIndex = assignment.questions.findIndex((question) => question.id === selectedQuestionId);
  const question = assignment.questions[questionIndex];
  const questionNumber = questionIndex + 1;
  const shownAnswer = showingAttempt ? originalAnswers[question.id] : answers[question.id];

  // Answers carried over from the previous assignment aren't a return visit, so during the
  // attempt the "Picking up" note says so instead of "Welcome back".
  const startedFromInAttempt = Boolean(submission.started_from_submission_id) && step === Step.ATTEMPT;
  const tracking = !isSubmitted;
  const { recordPaste } = useActivityTracking({
    client: activityClient,
    submissionId: submission.id,
    step,
    questionId: question.id,
    enabled: tracking,
  });

  // From the locked tutor: show the Assignment panel if it's hidden, then move focus to the
  // attempt form once it's on screen (which also scrolls it into view on narrow screens).
  function goToSubmit() {
    shell.current?.showPanel("instructions");
    requestAnimationFrame(() => document.getElementById(FINISH_ATTEMPT_ID)?.focus());
  }

  const questionIds = useMemo(() => assignment.questions.map((item) => item.id), [assignment.questions]);
  const mentionedIds = useMemo(
    () => new Set(mentioned.map((number) => questionIds[number - 1]).filter(Boolean)),
    [mentioned, questionIds],
  );
  // "Question 2" in a tutor reply opens it. Narrow screens stack the panes, so bring it into view.
  const questionLinks = useMemo(
    () => ({
      count: questionIds.length,
      onOpen: (number: number) => {
        const id = questionIds[number - 1];
        if (!id) return;
        setSelectedQuestionId(id);
        if (!window.matchMedia(WIDE_SCREEN).matches) {
          document.getElementById("workspace-answer")?.scrollIntoView({ block: "start" });
        }
      },
    }),
    [questionIds],
  );

  const progress = { answeredCount: answeredIds.size, questionCount: assignment.questions.length };
  const stepPanel =
    step === Step.ATTEMPT ? (
      <FinishAttemptPanel
        {...progress}
        saveStatus={work.saveStatus}
        lastSavedAt={work.lastSavedAt}
        isFinishing={work.isSubmitting}
        finishError={work.submitError}
        onFinish={work.finishAttempt}
      />
    ) : step === Step.FEEDBACK || step === Step.EVALUATE ? (
      <EvaluationPanel isSubmitting={work.isSubmitting} submitError={work.submitError} onSubmit={work.submitEvaluation} />
    ) : step === Step.REVISE ? (
      <FinishRevisionPanel
        {...progress}
        saveStatus={work.saveStatus}
        lastSavedAt={work.lastSavedAt}
        isSubmitting={work.isSubmitting}
        submitError={work.submitError}
        onFinish={work.finishRevision}
      />
    ) : (
      <ExplainStepNote submitted={isSubmitted} />
    );

  // Step 5 closes the AI tutor: its pane holds the follow-up questions, then the summary.
  const aiPanel = isSubmitted ? (
    <SubmittedSummary
      submittedAt={submission.submitted_at}
      interviewAnswers={submission.interview_answers}
      aiDeclaration={submission.ai_declaration}
    />
  ) : step === Step.EXPLAIN ? (
    <InterviewPanel
      submissionId={submission.id}
      loadQuestions={loadInterviewQuestions}
      isSubmitting={work.isSubmitting}
      submitError={work.submitError}
      onSubmit={work.submitExplanation}
    />
  ) : (
    <ChatPanel
      submissionId={submission.id}
      attemptSaved={!isAttemptStep}
      loadHistory={loadChatHistory}
      onGoToSubmit={goToSubmit}
      questionLinks={questionLinks}
      onMentionsChange={setMentioned}
    />
  );

  // The right panel's name follows what it holds in each step.
  const aiLabel = isSubmitted ? "Your submission" : step === Step.EXPLAIN ? "Follow-up questions" : "AI tutor";

  return (
    <WorkspaceShell
      ref={shell}
      collapsible
      aiLabel={aiLabel}
      header={
        <>
          <SidebarMenuButton />
          <h1 className="truncate text-sm font-semibold">{assignment.title}</h1>
          <StepStepper currentStep={assignment.currentStep} complete={isSubmitted} />
          <div className="ml-auto flex items-center gap-3">
            {!isSubmitted && <PauseButton onSave={work.saveNow} />}
            <AppearanceControl />
          </div>
        </>
      }
      notice={
        <>
          {showResumeBanner && !startedFromInAttempt && !isSubmitted && (
            <ResumeBanner submission={initialSubmission} onDismiss={() => setShowResumeBanner(false)} />
          )}
          {showStartedFrom && startedFromInAttempt && (
            <StartedFromNote onDismiss={() => setShowStartedFrom(false)} />
          )}
          {tracking && showActivityNotice && <ActivityNotice onDismiss={() => setShowActivityNotice(false)} />}
        </>
      }
      instructions={
        <AssignmentPanel
          instructions={assignment.instructions}
          dueAt={assignment.dueAt}
          points={assignment.points}
          questions={assignment.questions}
          selectedQuestionId={selectedQuestionId}
          answeredIds={answeredIds}
          mentionedIds={mentionedIds}
          onSelectQuestion={setSelectedQuestionId}
          footer={stepPanel}
        />
      }
      editor={
        <AnswerPanel
          // A new key per question, step and version gives a fresh editor that starts from the
          // right answer, and remounts it read-only when the step or the version changes.
          key={`${question.id}-${step}-${version}`}
          question={question}
          questionNumber={questionNumber}
          answer={shownAnswer}
          onAnswerChange={(value) => work.setAnswer(question.id, value)}
          readOnly={!isEditable}
          onPaste={recordPaste}
          fileActions={fileActions}
          // Tests run the latest saved work, so not after submitting or beside the old attempt.
          testActions={isSubmitted || showingAttempt ? undefined : testActions}
          toolbar={
            hasRevision && (
              <SegmentedControl
                legend="Which version to show"
                hideLegend
                segments={VERSIONS}
                value={version}
                onChange={setVersion}
                className="max-w-xs"
              />
            )
          }
        />
      }
      aiPanel={aiPanel}
      statusBar={
        <StatusBar
          question={question}
          questionNumber={questionNumber}
          questionCount={assignment.questions.length}
          currentStep={assignment.currentStep}
        />
      }
    />
  );
}
