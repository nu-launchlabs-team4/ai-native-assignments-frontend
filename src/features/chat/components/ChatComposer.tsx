import { useId, type FormEvent, type KeyboardEvent, type Ref } from "react";

import { Button } from "@/components/ui/Button";
import { CHAT_MAX_MESSAGE_LENGTH } from "@/lib/constants";

interface ChatComposerProps {
  draft: string;
  onDraftChange: (draft: string) => void;
  onSend: () => void;
  isSending: boolean;
  placeholder?: string;
  /** Lets the page put the cursor in the box, such as after the student picks a passage to ask about. */
  textareaRef?: Ref<HTMLTextAreaElement>;
}

/** Text box and send button for a new message to the tutor. */
export function ChatComposer({ draft, onDraftChange, onSend, isSending, placeholder = "Ask the tutor…", textareaRef }: ChatComposerProps) {
  const inputId = useId();
  const canSend = draft.trim().length > 0 && !isSending;

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (canSend) {
      onSend();
    }
  }

  // Enter sends, Shift+Enter adds a new line, like most chat apps.
  function handleKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) {
      event.preventDefault();
      event.currentTarget.form?.requestSubmit();
    }
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-2">
      <label htmlFor={inputId} className="sr-only">
        Message the AI tutor
      </label>
      <textarea
        id={inputId}
        ref={textareaRef}
        value={draft}
        onChange={(event) => onDraftChange(event.target.value)}
        onKeyDown={handleKeyDown}
        maxLength={CHAT_MAX_MESSAGE_LENGTH}
        rows={3}
        placeholder={placeholder}
        className="resize-none rounded-md border border-field bg-surface px-3 py-2 text-sm placeholder:text-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
      />
      <Button type="submit" disabled={!canSend} className="self-end">
        {isSending ? "Sending…" : "Send"}
      </Button>
    </form>
  );
}
