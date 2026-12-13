import type {SceneNode} from "../protocol/types";
import {conceptVisualScene, pickConceptVisual} from "./concept-visuals";
import type {ConceptVisual, InputDefinition} from "./types";

/**
 * Declarative shape components for A2S scenes.
 *
 * A model can return these nodes from its run. The same nodes draw in the
 * gallery and in the live Studio stage. No code or images are sent by a model;
 * it declares shapes, and the renderer draws them.
 */

const INK = "#102A43";
const PAPER = "#FFFDF6";
const CASE = "#FFF8EC";
const ACCENT = "#E0243D";
const SOFT = "#64748B";
const GRID = "#CBD5E1";
const HIGHLIGHT = "#FFFFFF";

export type ClockFaceShapeOptions = {
  cx: number;
  cy: number;
  radius: number;
  time: number;
  ink?: string;
  paper?: string;
  accent?: string;
};

export type PendulumShapeOptions = {
  pivotX: number;
  pivotY: number;
  length: number;
  angle: number;
  maxAngle: number;
  rodColor?: string;
  bobColor?: string;
  pathColor?: string;
};

export type ClockSceneOptions = {
  angle: number;
  time: number;
  maxAngle?: number;
  period?: number;
  title?: string;
  background?: string | null;
  accent?: string;
  ink?: string;
  caseColor?: string;
  faceColor?: string;
};

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

/** Keep SVG attributes stable between the server render and the browser. */
function round(value: number, digits = 3): number {
  const factor = 10 ** digits;
  return Math.round(value * factor) / factor;
}

function polar(cx: number, cy: number, radius: number, angle: number): {x: number; y: number} {
  return {
    x: round(cx + Math.cos(angle) * radius),
    y: round(cy + Math.sin(angle) * radius),
  };
}

function handEnd(
  cx: number,
  cy: number,
  length: number,
  fraction: number,
): {x: number; y: number} {
  return polar(cx, cy, length, fraction * Math.PI * 2 - Math.PI / 2);
}

/** A clock face with ticks, numerals and three hands that follow `time`. */
export function clockFaceShape(options: ClockFaceShapeOptions): SceneNode {
  const {cx, cy, radius} = options;
  const ink = options.ink ?? INK;
  const paper = options.paper ?? PAPER;
  const accent = options.accent ?? ACCENT;
  const time = Math.max(0, options.time);

  const ticks: SceneNode[] = Array.from({length: 12}, (_, index) => {
    const angle = (index / 12) * Math.PI * 2 - Math.PI / 2;
    const inner = polar(cx, cy, radius - 4, angle);
    const outer = polar(cx, cy, radius - 1, angle);
    return {
      type: "line",
      x1: inner.x,
      y1: inner.y,
      x2: outer.x,
      y2: outer.y,
      stroke: ink,
      width: index % 3 === 0 ? 2 : 1,
    };
  });

  const numerals: SceneNode[] = [12, 3, 6, 9].map((label, index) => {
    const angle = (index / 4) * Math.PI * 2 - Math.PI / 2;
    const point = polar(cx, cy, radius - 13, angle);
    return {
      type: "text",
      x: point.x,
      y: point.y + 3,
      text: String(label),
      size: 8,
      fill: ink,
      anchor: "middle",
      weight: 700,
    };
  });

  const hour = handEnd(cx, cy, radius * 0.48, (time / 43200) % 1);
  const minute = handEnd(cx, cy, radius * 0.7, (time / 3600) % 1);
  const second = handEnd(cx, cy, radius * 0.78, (time / 60) % 1);

  return {
    type: "group",
    id: "face",
    children: [
      {type: "circle", cx, cy, r: radius, fill: paper, stroke: ink, width: 3},
      {type: "circle", cx, cy, r: radius - 5, fill: "none", stroke: "#E5E7EB", width: 1},
      ...ticks,
      ...numerals,
      {type: "line", x1: cx, y1: cy, x2: hour.x, y2: hour.y, stroke: ink, width: 3},
      {type: "line", x1: cx, y1: cy, x2: minute.x, y2: minute.y, stroke: ink, width: 2},
      {type: "line", x1: cx, y1: cy, x2: second.x, y2: second.y, stroke: accent, width: 1.2},
      {type: "circle", cx, cy, r: 3.5, fill: ink},
      {type: "circle", cx, cy, r: 1.4, fill: paper},
    ],
  };
}

/** A pendulum group with a swing path, rod, pivot and weighted bob. */
export function pendulumShape(options: PendulumShapeOptions): SceneNode {
  const pivotX = options.pivotX;
  const pivotY = options.pivotY;
  const length = Math.max(4, options.length);
  const angle = clamp(options.angle, -Math.PI, Math.PI);
  const maxAngle = clamp(options.maxAngle, 0.001, Math.PI / 2);
  const rodColor = options.rodColor ?? INK;
  const bobColor = options.bobColor ?? ACCENT;
  const pathColor = options.pathColor ?? GRID;
  const bob = {
    x: round(pivotX + Math.sin(angle) * length),
    y: round(pivotY + Math.cos(angle) * length),
  };

  return {
    type: "group",
    id: "pendulum",
    children: [
      {
        type: "arc",
        cx: pivotX,
        cy: pivotY,
        r: length,
        startAngle: Math.PI / 2 - maxAngle,
        endAngle: Math.PI / 2 + maxAngle,
        stroke: pathColor,
        width: 1.2,
        dash: true,
      },
      {type: "line", x1: pivotX, y1: pivotY, x2: bob.x, y2: bob.y, stroke: rodColor, width: 3},
      {type: "circle", cx: pivotX, cy: pivotY, r: 4, fill: rodColor},
      {type: "circle", cx: bob.x, cy: bob.y, r: 10, fill: bobColor, stroke: rodColor, width: 2},
      {type: "ellipse", cx: bob.x - 2.5, cy: bob.y - 3, rx: 3, ry: 2, fill: HIGHLIGHT},
    ],
  };
}

/** A complete clock case with a working face and a pendulum below it. */
export function clockScene(options: ClockSceneOptions): SceneNode[] {
  const time = Math.max(0, options.time);
  const angle = clamp(options.angle, -Math.PI, Math.PI);
  const maxAngle = clamp(options.maxAngle ?? Math.abs(angle), 0.001, Math.PI / 2);
  const accent = options.accent ?? ACCENT;
  const ink = options.ink ?? INK;
  const caseColor = options.caseColor ?? CASE;
  const faceColor = options.faceColor ?? PAPER;
  const background = options.background ?? "#FFFFFF";
  const title = options.title ?? "Pendulum clock";

  const face = clockFaceShape({
    cx: 160,
    cy: 70,
    radius: 40,
    time,
    ink,
    paper: faceColor,
    accent,
  });
  const pendulum = pendulumShape({
    pivotX: 160,
    pivotY: 128,
    length: 54,
    angle,
    maxAngle,
    rodColor: ink,
    bobColor: accent,
    pathColor: GRID,
  });

  const scene: SceneNode[] = [];
  if (background && background !== "none") {
    scene.push({type: "rect", x: 0, y: 0, w: 320, h: 200, fill: background});
  }
  if (title) {
    scene.push({
      type: "text",
      x: 10,
      y: 12,
      text: title,
      size: 9,
      fill: ink,
      anchor: "start",
      weight: 800,
    });
  }
  scene.push(
    {
      type: "group",
      id: "clock",
      children: [
        {
          type: "rect",
          x: 100,
          y: 16,
          w: 120,
          h: 112,
          rx: 18,
          fill: caseColor,
          stroke: ink,
          width: 3,
        },
        {
          type: "polygon",
          points: [
            {x: 140, y: 16},
            {x: 180, y: 16},
            {x: 172, y: 8},
            {x: 148, y: 8},
          ],
          fill: caseColor,
          stroke: ink,
          width: 2,
        },
        face,
      ],
    },
    pendulum,
    {type: "ellipse", cx: 160, cy: 190, rx: 46, ry: 5, fill: "#E5E7EB"},
    {
      type: "text",
      x: 310,
      y: 198,
      text: `t = ${time.toFixed(2)} s`,
      size: 7,
      fill: SOFT,
      anchor: "end",
    },
  );

  if (options.period !== undefined && Number.isFinite(options.period)) {
    scene.push({
      type: "text",
      x: 10,
      y: 198,
      text: `T = ${options.period.toFixed(3)} s`,
      size: 7,
      fill: SOFT,
      anchor: "start",
    });
  }

  return scene;
}

export type ConceptSceneOptions = {
  title: string;
  equation?: string;
  parts?: Array<{label: string; detail: string}>;
  valueLabel?: string;
  value?: string;
  accent?: string;
  visual?: ConceptVisual;
  subject?: string;
  xKey?: string;
  values?: Record<string, number | string | boolean>;
  inputs?: InputDefinition[];
};

/**
 * A general explainer image for a model that has no hand-drawn scene.
 * The model picks a motif; long part details stay in the lesson, not the image.
 */
export function conceptScene(options: ConceptSceneOptions): SceneNode[] {
  const visual =
    options.visual ??
    pickConceptVisual({
      title: options.title,
      subject: options.subject,
      parts: options.parts,
    });
  return conceptVisualScene({
    title: options.title,
    parts: options.parts ?? [],
    valueLabel: options.valueLabel ?? "Value",
    value: options.value ?? "live",
    accent: options.accent ?? "#2563EB",
    visual,
    subject: options.subject,
    xKey: options.xKey,
    values: options.values,
    inputs: options.inputs,
  });
}
