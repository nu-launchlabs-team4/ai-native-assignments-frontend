import { SegmentedControl } from "@/components/ui/SegmentedControl";
import {
  AI_POLICY_LABELS,
  AIPolicy,
  FINAL_CHECK_LABELS,
  FinalCheck,
  HELP_LEVEL_LABELS,
  HelpLevel,
} from "@/lib/constants";

import type { AssignmentSettings } from "../types";

interface AssignmentSettingsFormProps {
  settings: AssignmentSettings;
  onChange: (settings: AssignmentSettings) => void;
}

interface Option<T extends string> {
  value: T;
  description: string;
}

const AI_POLICY_OPTIONS: readonly Option<AIPolicy>[] = [
  { value: AIPolicy.PROHIBITED, description: "Students work without the AI tutor." },
  { value: AIPolicy.PERMITTED, description: "Students may use the AI tutor for feedback after their attempt." },
  { value: AIPolicy.EXPECTED, description: "Students should use the AI tutor and evaluate its feedback." },
];

const HELP_LEVEL_OPTIONS: readonly Option<HelpLevel>[] = [
  { value: HelpLevel.HINTS, description: "Points to where to look, never how to fix it." },
  { value: HelpLevel.APPROACH, description: "Comments on the student's approach and reasoning." },
  { value: HelpLevel.CONCEPTS, description: "Explains the underlying concepts in depth." },
];

const FINAL_CHECK_OPTIONS: readonly Option<FinalCheck>[] = [
  { value: FinalCheck.AI_INTERVIEW, description: "Three questions the AI writes from each student's own work." },
  { value: FinalCheck.QUESTIONNAIRE, description: "The same questions, written by you, for every student." },
];

const RUBRIC_POINTS_SEGMENTS = [
  { value: "hidden", label: "Hidden" },
  { value: "shown", label: "Shown to students" },
] as const;

const EVALUATE_STEP_SEGMENTS = [
  { value: "on", label: "Students say what they make of it" },
  { value: "off", label: "Straight to revising" },
] as const;

const QUESTION_HELP_SEGMENTS = [
  { value: "on", label: "Tutor explains the questions" },
  { value: "off", label: "Off" },
] as const;

const TEST_RUN_SEGMENTS = [
  { value: "off", label: "Off" },
  { value: "on", label: "Students can run tests" },
] as const;

/** The professor's settings for the assignment: AI policy, help level, final check, rubric points and tests. */
export function AssignmentSettingsForm({ settings, onChange }: AssignmentSettingsFormProps) {
  return (
    <div className="flex flex-col gap-5">
      <SettingControl
        legend="AI policy"
        options={AI_POLICY_OPTIONS}
        labels={AI_POLICY_LABELS}
        value={settings.ai_policy}
        onChange={(ai_policy) => onChange({ ...settings, ai_policy })}
      />
      {settings.ai_policy !== AIPolicy.PROHIBITED && (
        <SegmentedControl
          legend="Before the attempt"
          segments={QUESTION_HELP_SEGMENTS}
          value={settings.question_help ? "on" : "off"}
          onChange={(choice) => onChange({ ...settings, question_help: choice === "on" })}
          hint={
            settings.question_help
              ? "Students can ask what a question means before they attempt it. The tutor can't see their work yet, and it won't help them solve it."
              : "The tutor opens only after each student submits their attempt."
          }
        />
      )}
      <SettingControl
        legend="AI help level"
        options={HELP_LEVEL_OPTIONS}
        labels={HELP_LEVEL_LABELS}
        value={settings.help_level}
        onChange={(help_level) => onChange({ ...settings, help_level })}
      />
      <SegmentedControl
        legend="After the feedback"
        segments={EVALUATE_STEP_SEGMENTS}
        value={settings.evaluate_step ? "on" : "off"}
        onChange={(choice) => onChange({ ...settings, evaluate_step: choice === "on" })}
        hint={
          settings.evaluate_step
            ? "Before revising, students say whether they agree with the tutor and what they'll change."
            : "Students go from the tutor's feedback straight to revising their answers."
        }
      />
      <SettingControl
        legend="Final check"
        options={FINAL_CHECK_OPTIONS}
        labels={FINAL_CHECK_LABELS}
        value={settings.final_check}
        onChange={(final_check) => onChange({ ...settings, final_check })}
      />
      <SegmentedControl
        legend="Rubric points"
        segments={RUBRIC_POINTS_SEGMENTS}
        value={settings.rubric_points_visible ? "shown" : "hidden"}
        onChange={(choice) => onChange({ ...settings, rubric_points_visible: choice === "shown" })}
        hint={
          settings.rubric_points_visible
            ? "Students see each criterion and its points."
            : "Students see what's graded, but not the points."
        }
      />
      <SegmentedControl
        legend="Running tests"
        segments={TEST_RUN_SEGMENTS}
        value={settings.test_runs_enabled ? "on" : "off"}
        onChange={(choice) => onChange({ ...settings, test_runs_enabled: choice === "on" })}
        hint={
          settings.test_runs_enabled
            ? "Students run their Java and Python projects' tests, and yours, in a sandbox. Each run shows in their trail."
            : "Students can't run tests from the workspace."
        }
      />
    </div>
  );
}

interface SettingControlProps<T extends string> {
  legend: string;
  options: readonly Option<T>[];
  labels: Record<T, string>;
  value: T;
  onChange: (value: T) => void;
}

// The hint explains the chosen option, so the professor sees what it means for students.
function SettingControl<T extends string>({ legend, options, labels, value, onChange }: SettingControlProps<T>) {
  return (
    <SegmentedControl
      legend={legend}
      segments={options.map((option) => ({ value: option.value, label: labels[option.value] }))}
      value={value}
      onChange={onChange}
      hint={options.find((option) => option.value === value)?.description}
    />
  );
}
