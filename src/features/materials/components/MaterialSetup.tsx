"use client";

import { useEffect, useId, useState } from "react";

import { Button } from "@/components/ui/Button";
import { ErrorMessage } from "@/components/ui/ErrorMessage";
import { ReviewLayout } from "@/features/submissions-review/components/ReviewLayout";
import { ApiError } from "@/lib/api";
import type { MaterialOut } from "@/lib/api-types";
import {
  MATERIAL_POLL_INTERVAL_MS,
  MAX_MATERIAL_TITLE_CHARS,
  MAX_MATERIAL_TOPICS,
  MaterialStatus,
  courseMaterialsRoute,
} from "@/lib/constants";

import { type DraftTopic, type MaterialDraft, draftProblem, newTopic, toDraft, toUpdateBody } from "../materials";
import type { MaterialsClient } from "../materials-client";
import { DeleteMaterial } from "./DeleteMaterial";
import { type MaterialAction, MaterialActions } from "./MaterialActions";
import { MaterialProgress } from "./MaterialProgress";
import { OpenPdfButton } from "./OpenPdfButton";
import { FIELD_CLASS } from "./fields";
import { TopicEditor } from "./TopicEditor";

interface MaterialSetupProps {
  initialMaterial: MaterialOut;
  client: MaterialsClient;
}

const SAVED_DRAFT = "Draft saved.";
const SAVED_PUBLISHED = "Saved. Students see the changes now.";
const PUBLISHED = "Students in this course can now read it.";
const FALLBACK_ERROR = "Something went wrong. Your edits are still here, so try again.";

/**
 * The professor's page for one material: the reading's progress while the PDF is read into
 * topics, a retry if it failed, then every topic to review and edit before publishing.
 */
export function MaterialSetup({ initialMaterial, client }: MaterialSetupProps) {
  const [material, setMaterial] = useState(initialMaterial);
  const [draft, setDraft] = useState<MaterialDraft | null>(() =>
    initialMaterial.status === MaterialStatus.READY ? toDraft(initialMaterial) : null,
  );
  const [pending, setPending] = useState<MaterialAction | "retry" | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [checks, setChecks] = useState({ count: 0, failed: false });
  const titleId = useId();
  const published = material.published_at !== null;

  function show(next: MaterialOut) {
    setMaterial(next);
    if (next.status === MaterialStatus.READY) setDraft(toDraft(next));
  }

  // While the PDF is read, check on it every few seconds. A failed check tries again.
  useEffect(() => {
    if (material.status !== MaterialStatus.PROCESSING) return;
    let cancelled = false;
    const timer = setTimeout(async () => {
      try {
        const next = await client.get(material.id);
        if (cancelled) return;
        setChecks((current) => ({ count: current.count + 1, failed: false }));
        setMaterial(next);
        if (next.status === MaterialStatus.READY) setDraft(toDraft(next));
      } catch {
        if (!cancelled) setChecks((current) => ({ count: current.count + 1, failed: true }));
      }
    }, MATERIAL_POLL_INTERVAL_MS);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [client, material.id, material.status, checks.count]);

  function edit(change: (current: MaterialDraft) => MaterialDraft) {
    setDraft((current) => (current ? change(current) : current));
    setNotice(null);
  }

  function updateTopic(index: number, topic: DraftTopic) {
    edit((current) => ({ ...current, topics: current.topics.map((item, at) => (at === index ? topic : item)) }));
  }

  function moveTopic(index: number, offset: -1 | 1) {
    edit((current) => {
      const topics = [...current.topics];
      [topics[index], topics[index + offset]] = [topics[index + offset], topics[index]];
      return { ...current, topics };
    });
  }

  async function run(action: MaterialAction, current: MaterialDraft) {
    setNotice(null);
    const problem = draftProblem(current);
    if (problem) {
      setError(problem);
      return;
    }
    setPending(action);
    setError(null);
    try {
      // Publishing saves first, so the latest edits are what students read.
      const saved = await client.save(material.id, toUpdateBody(current));
      const next = action === "publish" ? await client.publish(saved.id) : saved;
      show(next);
      setNotice(action === "publish" ? PUBLISHED : next.published_at ? SAVED_PUBLISHED : SAVED_DRAFT);
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : FALLBACK_ERROR);
    } finally {
      setPending(null);
    }
  }

  async function retry() {
    setPending("retry");
    setError(null);
    try {
      show(await client.retry(material.id));
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : FALLBACK_ERROR);
    } finally {
      setPending(null);
    }
  }

  const title = (draft?.title ?? material.title).trim() || "Untitled material";

  return (
    <ReviewLayout
      backHref={courseMaterialsRoute(material.course_id)}
      backLabel={`${material.course_title} materials`}
      eyebrow={published ? "Published course material" : "Review course material"}
      title={title}
      actions={<OpenPdfButton link={() => client.pdfLink(material.id)} />}
    >
      {material.status === MaterialStatus.PROCESSING && <MaterialProgress material={material} checkFailed={checks.failed} />}

      {material.status === MaterialStatus.FAILED && (
        <section aria-labelledby="failed-heading" className="flex flex-col items-start gap-3 rounded-xl border border-line bg-surface p-5">
          <h2 id="failed-heading" className="text-title">
            Reading this PDF didn&apos;t work
          </h2>
          <ErrorMessage className="text-callout">{material.error ?? "Something went wrong reading this PDF."}</ErrorMessage>
          <Button disabled={pending !== null} onClick={() => void retry()}>
            {pending === "retry" ? "Starting…" : "Try again"}
          </Button>
          {error && (
            <ErrorMessage role="alert" className="text-callout font-medium">
              {error}
            </ErrorMessage>
          )}
        </section>
      )}

      {material.status === MaterialStatus.READY && draft && (
        <>
          <div className="sticky top-0 z-20 -mx-6 border-b border-line bg-background/95 px-6 py-3 backdrop-blur">
            <MaterialActions
              pending={pending === "retry" ? null : pending}
              published={published}
              notice={notice}
              error={error}
              onSave={() => void run("save", draft)}
              onPublish={() => void run("publish", draft)}
            />
          </div>

          <fieldset disabled={pending !== null} className="m-0 flex min-w-0 flex-col gap-6 border-0 p-0">
            <div className="flex flex-col gap-2">
              <label htmlFor={titleId} className="text-footnote font-semibold">
                Title
              </label>
              <input
                id={titleId}
                value={draft.title}
                maxLength={MAX_MATERIAL_TITLE_CHARS}
                onChange={(event) => edit((current) => ({ ...current, title: event.target.value }))}
                className={FIELD_CLASS}
              />
            </div>

            <section aria-labelledby="topics-heading" className="flex flex-col gap-4">
              <div className="flex flex-col gap-1">
                <h2 id="topics-heading" className="text-title">
                  Topics
                </h2>
                <p className="text-callout text-muted">
                  {draft.topics.length} {draft.topics.length === 1 ? "topic" : "topics"}, in the order of the lecture.
                  Check each one reads correctly, and that its practice answers are right, before you publish.
                </p>
              </div>
              {draft.topics.map((topic, index) => (
                <TopicEditor
                  key={topic.key}
                  topic={topic}
                  number={index + 1}
                  total={draft.topics.length}
                  onChange={(updated) => updateTopic(index, updated)}
                  onRemove={() => edit((current) => ({ ...current, topics: current.topics.filter((_, at) => at !== index) }))}
                  onMove={(offset) => moveTopic(index, offset)}
                />
              ))}
              {draft.topics.length < MAX_MATERIAL_TOPICS && (
                <Button
                  variant="tinted"
                  className="self-start"
                  onClick={() => edit((current) => ({ ...current, topics: [...current.topics, newTopic()] }))}
                >
                  Add topic
                </Button>
              )}
            </section>
          </fieldset>
        </>
      )}

      <DeleteMaterial
        client={client}
        materialId={material.id}
        courseId={material.course_id}
        title={title}
        disabled={pending !== null}
      />
    </ReviewLayout>
  );
}
