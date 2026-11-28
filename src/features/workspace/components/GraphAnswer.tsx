"use client";

import { type FormEvent, useId, useState } from "react";

import { Button } from "@/components/ui/Button";
import { ErrorMessage } from "@/components/ui/ErrorMessage";
import { MAX_GRAPH_EDGE_LABEL_CHARS, MAX_GRAPH_NODE_LABEL_CHARS } from "@/lib/constants";

import {
  edgeProblem,
  type Graph,
  newNodeId,
  nodeNameProblem,
  parseGraph,
  serializeGraph,
  suggestedNodeName,
} from "../graph";
import { GraphDrawing } from "./GraphDrawing";

const FIELD =
  "rounded-md border border-field bg-surface px-3 py-1.5 text-sm text-foreground placeholder:text-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus pointer-coarse:min-h-11";

interface GraphAnswerProps {
  /** The saved answer: {"nodes": [...], "edges": [...]}. */
  value: string;
  ariaLabel: string;
  onChange: (value: string) => void;
  readOnly?: boolean;
}

/**
 * A directed graph the student builds with buttons and fields (so it works by keyboard),
 * drawn live beside them. Only changes the backend accepts are saved.
 */
export function GraphAnswer({ value, ariaLabel, onChange, readOnly = false }: GraphAnswerProps) {
  const graph = parseGraph(value);

  return (
    <fieldset aria-label={ariaLabel} className="flex flex-col gap-6 p-4 lg:flex-row lg:items-start">
      <div className="lg:w-1/2">
        <GraphDrawing graph={graph} />
      </div>
      {readOnly ? (
        <ArrowList graph={graph} />
      ) : (
        <div className="flex flex-col gap-6 lg:w-1/2">
          <NodesEditor graph={graph} onChange={(next) => onChange(serializeGraph(next))} />
          <ArrowsEditor graph={graph} onChange={(next) => onChange(serializeGraph(next))} />
        </div>
      )}
    </fieldset>
  );
}

function NodesEditor({ graph, onChange }: { graph: Graph; onChange: (graph: Graph) => void }) {
  const newNameId = useId();
  const [name, setName] = useState("");
  const [problem, setProblem] = useState<string | null>(null);

  function add(event: FormEvent) {
    event.preventDefault();
    const label = name.trim() || suggestedNodeName(graph);
    const issue = nodeNameProblem(graph, label);
    setProblem(issue);
    if (issue) return;
    onChange({ ...graph, nodes: [...graph.nodes, { id: newNodeId(graph), label }] });
    setName("");
  }

  function remove(id: string) {
    // Its arrows go with it.
    onChange({
      nodes: graph.nodes.filter((node) => node.id !== id),
      edges: graph.edges.filter((edge) => edge.from !== id && edge.to !== id),
    });
  }

  return (
    <section aria-labelledby={`${newNameId}-heading`} className="flex flex-col gap-2">
      <h4 id={`${newNameId}-heading`} className="text-sm font-semibold">
        Nodes
      </h4>
      {graph.nodes.length > 0 && (
        <ul className="flex flex-col gap-1.5">
          {graph.nodes.map((node) => (
            <NodeRow
              key={node.id}
              graph={graph}
              id={node.id}
              label={node.label}
              onRename={(label) => onChange({ ...graph, nodes: graph.nodes.map((n) => (n.id === node.id ? { ...n, label } : n)) })}
              onRemove={() => remove(node.id)}
            />
          ))}
        </ul>
      )}
      <form onSubmit={add} className="flex gap-2">
        <label htmlFor={newNameId} className="sr-only">
          New node name
        </label>
        <input
          id={newNameId}
          value={name}
          maxLength={MAX_GRAPH_NODE_LABEL_CHARS}
          placeholder={suggestedNodeName(graph)}
          onChange={(event) => {
            setName(event.target.value);
            setProblem(null);
          }}
          className={`min-w-0 flex-1 ${FIELD}`}
        />
        <Button type="submit" variant="tinted" size="small">
          Add node
        </Button>
      </form>
      {problem && (
        <ErrorMessage role="alert" className="text-footnote">
          {problem}
        </ErrorMessage>
      )}
    </section>
  );
}

interface NodeRowProps {
  graph: Graph;
  id: string;
  label: string;
  onRename: (label: string) => void;
  onRemove: () => void;
}

/** One node: its name (saved only when it's a valid, different name) and Remove. */
function NodeRow({ graph, id, label, onRename, onRemove }: NodeRowProps) {
  const inputId = useId();
  const [draft, setDraft] = useState(label);
  const problem = draft === label ? null : nodeNameProblem(graph, draft, id);

  return (
    <li className="flex flex-col gap-1">
      <div className="flex items-center gap-2">
        <label htmlFor={inputId} className="sr-only">
          Name of node {label}
        </label>
        <input
          id={inputId}
          value={draft}
          maxLength={MAX_GRAPH_NODE_LABEL_CHARS}
          aria-invalid={problem ? true : undefined}
          onChange={(event) => {
            setDraft(event.target.value);
            if (nodeNameProblem(graph, event.target.value, id) === null) onRename(event.target.value.trim());
          }}
          className={`min-w-0 flex-1 ${FIELD}`}
        />
        <Button variant="plain" size="small" onClick={onRemove} aria-label={`Remove node ${label}`}>
          Remove
        </Button>
      </div>
      {problem && <ErrorMessage className="text-footnote">{problem}</ErrorMessage>}
    </li>
  );
}

function ArrowsEditor({ graph, onChange }: { graph: Graph; onChange: (graph: Graph) => void }) {
  const idPrefix = useId();
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [label, setLabel] = useState("");
  const [problem, setProblem] = useState<string | null>(null);
  const names = new Map(graph.nodes.map((node) => [node.id, node.label]));

  function add(event: FormEvent) {
    event.preventDefault();
    const issue = edgeProblem(graph, from, to, label.trim());
    setProblem(issue);
    if (issue) return;
    onChange({ ...graph, edges: [...graph.edges, { from, to, label: label.trim() }] });
    setLabel("");
  }

  if (graph.nodes.length < 2) {
    return <p className="text-sm text-muted">Add at least two nodes to draw an arrow between them.</p>;
  }

  return (
    <section aria-labelledby={`${idPrefix}-heading`} className="flex flex-col gap-2">
      <h4 id={`${idPrefix}-heading`} className="text-sm font-semibold">
        Arrows
      </h4>
      {graph.edges.length > 0 && (
        <ul className="flex flex-col gap-1">
          {graph.edges.map((edge) => {
            const text = `${names.get(edge.from)} → ${names.get(edge.to)}`;
            return (
              <li key={`${edge.from}>${edge.to}`} className="flex items-center justify-between gap-2 text-sm">
                <span>
                  {text}
                  {edge.label && <span className="text-muted"> ({edge.label})</span>}
                </span>
                <Button
                  variant="plain"
                  size="small"
                  aria-label={`Remove arrow ${text}`}
                  onClick={() => onChange({ ...graph, edges: graph.edges.filter((e) => e !== edge) })}
                >
                  Remove
                </Button>
              </li>
            );
          })}
        </ul>
      )}
      <form onSubmit={add} className="flex flex-wrap items-end gap-2">
        {(
          [
            ["From", from, setFrom],
            ["To", to, setTo],
          ] as const
        ).map(([text, current, set]) => (
          <div key={text} className="flex flex-col gap-1">
            <label htmlFor={`${idPrefix}-${text}`} className="text-footnote font-medium text-muted">
              {text}
            </label>
            <select
              id={`${idPrefix}-${text}`}
              value={current}
              onChange={(event) => {
                set(event.target.value);
                setProblem(null);
              }}
              className={FIELD}
            >
              <option value="">Choose</option>
              {graph.nodes.map((node) => (
                <option key={node.id} value={node.id}>
                  {node.label}
                </option>
              ))}
            </select>
          </div>
        ))}
        <div className="flex min-w-32 flex-1 flex-col gap-1">
          <label htmlFor={`${idPrefix}-label`} className="text-footnote font-medium text-muted">
            Label (optional)
          </label>
          <input
            id={`${idPrefix}-label`}
            value={label}
            maxLength={MAX_GRAPH_EDGE_LABEL_CHARS}
            placeholder="W(A) before R(A)"
            onChange={(event) => setLabel(event.target.value)}
            className={FIELD}
          />
        </div>
        <Button type="submit" variant="tinted" size="small">
          Add arrow
        </Button>
      </form>
      {problem && (
        <ErrorMessage role="alert" className="text-footnote">
          {problem}
        </ErrorMessage>
      )}
    </section>
  );
}

/** The arrows in words, for the read-only view. */
function ArrowList({ graph }: { graph: Graph }) {
  const names = new Map(graph.nodes.map((node) => [node.id, node.label]));
  if (graph.nodes.length === 0) return <p className="text-sm text-muted">No graph drawn.</p>;
  return (
    <div className="flex flex-col gap-1 text-sm lg:w-1/2">
      <p>
        <span className="font-semibold">Nodes:</span> {graph.nodes.map((node) => node.label).join(", ")}
      </p>
      <p className="font-semibold">Arrows:</p>
      {graph.edges.length === 0 ? (
        <p className="text-muted">None</p>
      ) : (
        <ul className="list-inside list-disc">
          {graph.edges.map((edge) => (
            <li key={`${edge.from}>${edge.to}`}>
              {names.get(edge.from)} → {names.get(edge.to)}
              {edge.label && <span className="text-muted"> ({edge.label})</span>}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
