import type { ChatRole } from "@/lib/constants";

/**
 * Where a tutor reply points in the student's code (backend #85): a question, its lines
 * (1-based, inclusive) and a short note on what to look at, never the fix. `file` names the
 * file within a code project answer.
 */
export interface FeedbackLocation {
  question_id: string;
  start_line: number;
  end_line: number;
  note: string;
  file?: string | null;
}

/** One message in the tutor conversation, as the panel shows it. */
export interface ChatMessage {
  id: string;
  role: ChatRole;
  content: string;
  created_at: string;
  /** Tutor replies only: where in the code the reply points. Empty when it points nowhere. */
  locations?: FeedbackLocation[];
  /** Student messages about course materials: the passage they asked about, shown above it. */
  quote?: string | null;
}
