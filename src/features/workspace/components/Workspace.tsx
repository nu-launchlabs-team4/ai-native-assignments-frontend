"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import { AppearanceControl } from "@/components/AppearanceControl";
import { type Segment, SegmentedControl } from "@/components/ui/SegmentedControl";
import { SidebarMenuButton } from "@/features/app-shell/components/SidebarMenuButton";
import { ChatPanel, type LatestFeedback } from "@/features/chat/components/ChatPanel";
import { locationKey, locationsIn } from "@/features/chat/feedback-locations";
import type { FeedbackLocation } from "@/features/chat/types";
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
import { type ChangedQuestion, FinishRevisionPanel } from "./FinishRevisionPanel";
import { InterviewPanel } from "./InterviewPanel";
import { PauseButton } from "./PauseButton";
import { isResuming, ResumeBanner } from "./ResumeBanner";
import { StartedFromNote } from "./StartedFromNote";
import { StartRevisionPanel } from "./StartRevisionPanel";
import { StatusBar } from "./StatusBar";
import { StepStepper } from "./StepStepper";
import { SubmittedSummary } from "./SubmittedSummary";
import { WaitingForFeedback } from "./WaitingForFeedback";
import { WellDoneDialog } from "./WellDoneDialog";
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
  const requestFirstFeedback = useCallback(() => client.requestFirstFeedback(submissionId), [client, submissionId]);
  // Whether the tutor's feedback on the attempt is on screen: the next step waits for it.
  const [feedbackReady, setFeedbackReady] = useState(false);
  // The "Well done" moment, shown once right after the final submit (not on a later visit).
  const [celebrating, setCelebrating] = useState(false);
  const shell = useRef<WorkspaceShellHandle>(null);
  // What the tutor's latest reply points to. Highlights the student has since edited are
  // cleared; new feedback brings a fresh set.
  const [feedback, setFeedback] = useState<LatestFeedback>({ questions: [], locations: [] });
  const [cleared, setCleared] = useState<ReadonlySet<string>>(new Set());
  const [reveal, setReveal] = useState<{ location: FeedbackLocation; request: number } | null>(null);
  const takeFeedback = useCallback((latest: LatestFeedback) => {
    setFeedback(latest);
    setCleared(new Set());
  }, []);
  const clearHighlight = useCallback((key: string) => {
    setCleared((current) => new Set(current).add(key));
  }, []);
  // Choosing a question by hand drops any pending scroll, so coming back doesn't jump again.
  const selectQuestion = useCallback((id: string) => {
    setSelectedQuestionId(id);
    setReveal(null);
  }, []);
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
    () => new Set(feedback.questions.map((number) => questionIds[number - 1]).filter(Boolean)),
    [feedback.questions, questionIds],
  );
  // "Question 2" or a line range in a tutor reply opens that question. Narrow screens stack
  // the panes, so bring the answer into view.
  const questionLinks = useMemo(() => {
    function open(id: string) {
      setSelectedQuestionId(id);
      if (!window.matchMedia(WIDE_SCREEN).matches) {
        document.getElementById("workspace-answer")?.scrollIntoView({ block: "start" });
      }
    }
    return {
      count: questionIds.length,
      onOpen: (number: number) => {
        const id = questionIds[number - 1];
        if (!id) return;
        open(id);
        setReveal(null);
      },
      numberOf: (id: string) => {
        const index = questionIds.indexOf(id);
        return index === -1 ? null : index + 1;
      },
      onOpenLocation: (location: FeedbackLocation) => {
        if (!questionIds.includes(location.question_id)) return;
        open(location.question_id);
        setReveal((current) => ({ location, request: (current?.request ?? 0) + 1 }));
      },
    };
  }, [questionIds]);

  // This question's pointers still to show, and the scroll request if it's for this question.
  const questionLocations = useMemo(
    () => locationsIn(feedback.locations, question.id).filter((location) => !cleared.has(locationKey(location))),
    [feedback.locations, question.id, cleared],
  );
  const answerFeedback = {
    locations: questionLocations,
    onEdited: clearHighlight,
    reveal: reveal?.location.question_id === question.id ? reveal : null,
    onReveal: questionLinks.onOpenLocation,
  };

  const progress = { answeredCount: answeredIds.size, questionCount: assignment.questions.length };
  // The questions whose answer changed since the attempt: each needs a reason when handed in.
  const changedQuestions = useMemo<ChangedQuestion[]>(
    () =>
      step === Step.REVISE
        ? assignment.questions.flatMap((item, index) =>
            (answers[item.id] ?? "").trim() !== (submission.attempt_answers[item.id] ?? "").trim()
              ? [{ id: item.id, number: index + 1 }]
              : [],
          )
        : [],
    [step, assignment.questions, answers, submission.attempt_answers],
  );
  const { submitExplanation } = work;
  const submitAndCelebrate = useCallback(
    async (body: Parameters<typeof submitExplanation>[0]) => {
      const submitted = await submitExplanation(body);
      if (submitted) setCelebrating(true);
      return submitted;
    },
    [submitExplanation],
  );
  const isFeedbackStep = step === Step.FEEDBACK || step === Step.EVALUATE;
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
    ) : isFeedbackStep && !feedbackReady ? (
      <WaitingForFeedback />
    ) : isFeedbackStep && assignment.evaluateStep ? (
      <EvaluationPanel isSubmitting={work.isSubmitting} submitError={work.submitError} onSubmit={work.submitEvaluation} />
    ) : isFeedbackStep ? (
      <StartRevisionPanel isSubmitting={work.isSubmitting} submitError={work.submitError} onStart={work.startRevision} />
    ) : step === Step.REVISE ? (
      <FinishRevisionPanel
        {...progress}
        changedQuestions={changedQuestions}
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
      onSubmit={submitAndCelebrate}
    />
  ) : (
    <ChatPanel
      submissionId={submission.id}
      attemptSaved={!isAttemptStep}
      questionHelp={assignment.questionHelp}
      loadHistory={loadChatHistory}
      onGoToSubmit={goToSubmit}
      questionLinks={questionLinks}
      onFeedbackChange={takeFeedback}
      feedbackSince={isFeedbackStep ? (submission.attempt_submitted_at ?? null) : null}
      requestFirstFeedback={requestFirstFeedback}
      onFeedbackReady={setFeedbackReady}
    />
  );

  // The right panel's name follows what it holds in each step.
  const aiLabel = isSubmitted ? "Your submission" : step === Step.EXPLAIN ? "Follow-up questions" : "AI tutor";

  return (
    <>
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
            onSelectQuestion={selectQuestion}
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
            feedback={answerFeedback}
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
      {celebrating && (
        <WellDoneDialog
          assignmentTitle={assignment.title}
          revisedCount={Object.keys(submission.revision_reasons ?? {}).length}
          onClose={() => setCelebrating(false)}
        />
      )}
    </>
  );
}
