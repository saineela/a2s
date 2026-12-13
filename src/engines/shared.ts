import type {
  Observation,
  SceneNode,
  SimulationResult,
  SimulationSeries,
  SimulationSpec,
} from "../protocol/types";

export const W = 320;
export const H = 200;

export const INK = "#102A43";
export const SOFT = "#52667A";
export const LINE = "#B7C4D1";
export const GRID = "#E3EAF1";
export const PAPER = "#F7FAFC";
export const BRAND = "#0F9B8E";
export const BLUE = "#2F80C9";
export const AMBER = "#E8A317";
export const RED = "#D64545";
export const GREEN = "#2F9E63";
export const VIOLET = "#7A5AF8";

export function paramNumber(spec: SimulationSpec, key: string, fallback: number): number {
  const value = spec.params[key];
  return typeof value === "number" && Number.isFinite(value) ? value : fallback;
}

export function paramString(spec: SimulationSpec, key: string, fallback: string): string {
  const value = spec.params[key];
  return typeof value === "string" ? value : fallback;
}

export function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

export function round(value: number, digits = 2): number {
  const factor = 10 ** digits;
  return Math.round(value * factor) / factor;
}

export function fmt(value: number, digits = 2): string {
  if (!Number.isFinite(value)) return "—";
  const rounded = round(value, digits);
  return `${rounded}`;
}

export function text(
  x: number,
  y: number,
  label: string,
  options: {size?: number; fill?: string; anchor?: "start" | "middle" | "end"; weight?: number} = {},
): SceneNode {
  return {
    type: "text",
    x,
    y,
    text: label,
    size: options.size ?? 9,
    fill: options.fill ?? INK,
    anchor: options.anchor ?? "start",
    weight: options.weight ?? 500,
  };
}

export function chart(
  series: SimulationSeries,
  options: {
    xMin: number;
    xMax: number;
    yMin: number;
    yMax: number;
    xLabel?: string;
    yLabel?: string;
    color?: string;
    box?: {x: number; y: number; w: number; h: number};
  },
): SceneNode[] {
  const box = options.box ?? {x: 44, y: 20, w: 246, h: 140};
  const xRange = options.xMax - options.xMin || 1;
  const yRange = options.yMax - options.yMin || 1;
  const px = (x: number) => box.x + ((x - options.xMin) / xRange) * box.w;
  const py = (y: number) => box.y + box.h - ((y - options.yMin) / yRange) * box.h;
  const nodes: SceneNode[] = [
    {type: "rect", x: box.x, y: box.y, w: box.w, h: box.h, fill: "#FFFFFF", stroke: GRID, rx: 6},
  ];
  for (let i = 1; i <= 3; i += 1) {
    const y = box.y + (box.h * i) / 4;
    nodes.push({type: "line", x1: box.x, y1: y, x2: box.x + box.w, y2: y, stroke: GRID, width: 1});
  }
  nodes.push(
    {type: "line", x1: box.x, y1: box.y, x2: box.x, y2: box.y + box.h, stroke: LINE, width: 1},
    {
      type: "line",
      x1: box.x,
      y1: box.y + box.h,
      x2: box.x + box.w,
      y2: box.y + box.h,
      stroke: LINE,
      width: 1,
    },
    {
      type: "polyline",
      points: series.points.map((point) => ({x: px(point.x), y: py(point.y)})),
      stroke: options.color ?? BRAND,
      width: 2,
    },
    text(box.x + box.w / 2, box.y + box.h + 16, options.xLabel ?? series.xLabel, {
      size: 8,
      fill: SOFT,
      anchor: "middle",
    }),
    text(box.x - 6, box.y + 4, options.yLabel ?? series.yLabel, {
      size: 8,
      fill: SOFT,
      anchor: "end",
    }),
  );
  return nodes;
}

export function baseResult(input: {
  spec: SimulationSpec;
  headline: string;
  summary: string;
  scene: SceneNode[];
  values?: Record<string, number | string | boolean>;
  observations?: Observation[];
  safety?: string[];
  explanation?: string;
  misconceptions?: string[];
  equation?: string;
  series?: SimulationSeries;
  goalMet?: boolean;
}): SimulationResult {
  const {spec} = input;
  return {
    simulationId: spec.id,
    engine: spec.engine,
    headline: input.headline,
    summary: input.summary,
    values: input.values ?? {},
    observations: input.observations ?? [],
    series: input.series,
    scene: input.scene,
    equation: input.equation,
    safety: input.safety ?? [],
    explanation: input.explanation ?? input.summary,
    misconceptions: input.misconceptions ?? [],
    knowledge: spec.knowledge,
    goal: spec.goal
      ? {
          prompt: spec.goal.prompt,
          answer: spec.goal.answer,
          met: input.goalMet,
        }
      : undefined,
  };
}
