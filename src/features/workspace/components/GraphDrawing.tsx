import { useId } from "react";

import { describeGraph, type Graph } from "../graph";

const SIZE = 320;
const NODE_RADIUS = 22;

interface Point {
  x: number;
  y: number;
}

/** Nodes evenly around a circle, the first at the top, so any graph reads clearly. */
function layout(count: number): Point[] {
  const center = SIZE / 2;
  const radius = count === 1 ? 0 : SIZE / 2 - NODE_RADIUS - 24;
  return Array.from({ length: count }, (_, index) => {
    const angle = -Math.PI / 2 + (2 * Math.PI * index) / count;
    return { x: center + radius * Math.cos(angle), y: center + radius * Math.sin(angle) };
  });
}

/** An arrow from one node's edge to the other's. Bent when the reverse arrow exists too. */
function arrowPath(from: Point, to: Point, bent: boolean): { d: string; labelAt: Point } {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const length = Math.hypot(dx, dy) || 1;
  const ux = dx / length;
  const uy = dy / length;
  const start = { x: from.x + ux * NODE_RADIUS, y: from.y + uy * NODE_RADIUS };
  const end = { x: to.x - ux * (NODE_RADIUS + 4), y: to.y - uy * (NODE_RADIUS + 4) };
  const middle = { x: (start.x + end.x) / 2, y: (start.y + end.y) / 2 };
  if (!bent) return { d: `M ${start.x} ${start.y} L ${end.x} ${end.y}`, labelAt: middle };
  // Bend to the arrow's right, so the two arrows of a pair don't overlap.
  const control = { x: middle.x - uy * 36, y: middle.y + ux * 36 };
  return {
    d: `M ${start.x} ${start.y} Q ${control.x} ${control.y} ${end.x} ${end.y}`,
    labelAt: { x: (middle.x + control.x) / 2, y: (middle.y + control.y) / 2 },
  };
}

/** The graph drawn as nodes and arrows. Screen readers get it in words. */
export function GraphDrawing({ graph }: { graph: Graph }) {
  const markerId = useId();
  const points = layout(graph.nodes.length);
  const at = new Map(graph.nodes.map((node, index) => [node.id, points[index]]));
  const pairs = new Set(graph.edges.map((edge) => `${edge.from}>${edge.to}`));

  return (
    <svg
      viewBox={`0 0 ${SIZE} ${SIZE}`}
      role="img"
      aria-label={describeGraph(graph)}
      className="mx-auto block w-full max-w-sm text-foreground"
    >
      <defs>
        <marker id={markerId} viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
          <path d="M 0 0 L 10 5 L 0 10 z" fill="currentColor" />
        </marker>
      </defs>
      {graph.edges.map((edge) => {
        const from = at.get(edge.from);
        const to = at.get(edge.to);
        if (!from || !to) return null;
        const { d, labelAt } = arrowPath(from, to, pairs.has(`${edge.to}>${edge.from}`));
        return (
          <g key={`${edge.from}>${edge.to}`}>
            <path d={d} fill="none" stroke="currentColor" strokeWidth="1.5" markerEnd={`url(#${markerId})`} />
            {edge.label && (
              <text x={labelAt.x} y={labelAt.y - 4} textAnchor="middle" className="fill-muted text-[10px]">
                {edge.label}
              </text>
            )}
          </g>
        );
      })}
      {graph.nodes.map((node, index) => (
        <g key={node.id}>
          <circle cx={points[index].x} cy={points[index].y} r={NODE_RADIUS} className="fill-surface stroke-brand-text" strokeWidth="2" />
          <text
            x={points[index].x}
            y={points[index].y}
            textAnchor="middle"
            dominantBaseline="central"
            className="fill-foreground text-[12px] font-semibold"
          >
            {node.label.length > 6 ? `${node.label.slice(0, 5)}…` : node.label}
          </text>
        </g>
      ))}
    </svg>
  );
}
