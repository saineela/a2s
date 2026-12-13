import type {SceneNode, SimulationSeries} from "../protocol/types";
import {BRAND, BLUE, GREEN, GRID, INK, LINE, PAPER, RED, SOFT, text} from "../engines/shared";
import type {OutputDefinition, VisualizationSpec} from "./types";

const W = 320;
const H = 200;

function pretty(value: number | string | boolean): string {
  if (typeof value === "boolean") return value ? "Yes" : "No";
  if (typeof value === "number") {
    if (!Number.isFinite(value)) return "—";
    const magnitude = Math.abs(value);
    if (magnitude !== 0 && (magnitude < 0.001 || magnitude >= 100000)) return value.toExponential(2);
    return String(Number(value.toFixed(3)));
  }
  return value.length > 22 ? `${value.slice(0, 21)}…` : value;
}

export function chartScene(
  series: SimulationSeries,
  options: {title: string; kind?: "line" | "scatter" | "bar"; equation?: string; color?: string},
): SceneNode[] {
  const points = series.points.filter((point) => Number.isFinite(point.x) && Number.isFinite(point.y));
  const box = {x: 48, y: 34, w: 240, h: 122};
  if (points.length === 0) {
    return [
      {type: "rect", x: 0, y: 0, w: W, h: H, fill: "#FFFFFF"},
      text(W / 2, H / 2, "No data points", {anchor: "middle", fill: SOFT}),
    ];
  }
  const xs = points.map((point) => point.x);
  const ys = points.map((point) => point.y);
  let xMin = Math.min(...xs);
  let xMax = Math.max(...xs);
  let yMin = Math.min(0, ...ys);
  let yMax = Math.max(...ys);
  if (xMin === xMax) xMax = xMin + 1;
  if (yMin === yMax) yMax = yMin + 1;
  const xPad = (xMax - xMin) * 0.04;
  const yPad = (yMax - yMin) * 0.08;
  xMin -= xPad;
  xMax += xPad;
  yMin -= yPad;
  yMax += yPad;
  const px = (x: number) => box.x + ((x - xMin) / (xMax - xMin)) * box.w;
  const py = (y: number) => box.y + box.h - ((y - yMin) / (yMax - yMin)) * box.h;

  const scene: SceneNode[] = [
    {type: "rect", x: 0, y: 0, w: W, h: H, fill: "#FFFFFF"},
    {type: "rect", x: box.x, y: box.y, w: box.w, h: box.h, fill: "#FCFDFE", stroke: GRID, rx: 5},
  ];
  for (let index = 1; index <= 3; index += 1) {
    const y = box.y + (box.h * index) / 4;
    scene.push({type: "line", x1: box.x, y1: y, x2: box.x + box.w, y2: y, stroke: GRID, width: 1});
  }
  if (yMin < 0 && yMax > 0) {
    scene.push({type: "line", x1: box.x, y1: py(0), x2: box.x + box.w, y2: py(0), stroke: LINE, width: 1, dash: true});
  }
  scene.push(
    {type: "line", x1: box.x, y1: box.y, x2: box.x, y2: box.y + box.h, stroke: LINE, width: 1},
    {type: "line", x1: box.x, y1: box.y + box.h, x2: box.x + box.w, y2: box.y + box.h, stroke: LINE, width: 1},
    text(W / 2, 18, options.title, {anchor: "middle", size: 10, weight: 700, fill: INK}),
  );

  if (options.kind === "bar") {
    const slot = box.w / Math.max(1, points.length);
    const width = Math.max(3, Math.min(26, slot * 0.62));
    points.forEach((point, index) => {
      const x = box.x + slot * index + (slot - width) / 2;
      const top = py(Math.max(0, point.y));
      const zero = py(0);
      const y = Math.min(top, zero);
      const height = Math.max(1, Math.abs(zero - top));
      scene.push({
        type: "rect",
        x,
        y,
        w: width,
        h: height,
        fill: point.y < 0 ? RED : options.color ?? BLUE,
        rx: 2,
      });
    });
  } else {
    scene.push({
      type: "polyline",
      points: points.map((point) => ({x: px(point.x), y: py(point.y)})),
      stroke: options.color ?? BRAND,
      width: 2.2,
    });
    if (options.kind === "scatter") {
      for (const point of points.slice(0, 80)) {
        scene.push({type: "circle", cx: px(point.x), cy: py(point.y), r: 1.7, fill: options.color ?? BRAND});
      }
    }
  }

  scene.push(
    text(box.x + box.w / 2, 176, series.xLabel, {anchor: "middle", size: 8, fill: SOFT}),
    text(box.x - 8, box.y + 4, series.yLabel, {anchor: "end", size: 8, fill: SOFT}),
    text(box.x + 2, box.y + box.h + 10, pretty(xMin), {size: 7, fill: SOFT}),
    text(box.x + box.w - 2, box.y + box.h + 10, pretty(xMax), {anchor: "end", size: 7, fill: SOFT}),
    text(box.x - 5, py(yMax) + 4, pretty(yMax), {anchor: "end", size: 7, fill: SOFT}),
  );
  if (options.equation) {
    scene.push(text(W / 2, 194, options.equation.slice(0, 74), {anchor: "middle", size: 7.5, fill: SOFT}));
  }
  return scene;
}

export function valueScene(
  values: Record<string, number | string | boolean>,
  outputs: OutputDefinition[],
  options: {title: string; equation?: string},
): SceneNode[] {
  const picked = outputs.filter((output) => values[output.key] !== undefined).slice(0, 4);
  const scene: SceneNode[] = [
    {type: "rect", x: 0, y: 0, w: W, h: H, fill: "#FFFFFF"},
    {type: "rect", x: 10, y: 8, w: 300, h: 30, fill: PAPER, stroke: GRID, rx: 7},
    text(160, 27, options.title.slice(0, 52), {anchor: "middle", size: 10, weight: 700, fill: INK}),
  ];
  const boxWidth = picked.length <= 2 ? 136 : 92;
  const gap = 9;
  const total = picked.length * boxWidth + Math.max(0, picked.length - 1) * gap;
  const startX = (W - total) / 2;
  picked.forEach((output, index) => {
    const x = startX + index * (boxWidth + gap);
    const value = values[output.key];
    const numeric = typeof value === "number" ? value : undefined;
    scene.push(
      {type: "rect", x, y: 50, w: boxWidth, h: 76, fill: "#F8FBFD", stroke: GRID, rx: 8},
      text(x + boxWidth / 2, 66, output.label.slice(0, 18), {anchor: "middle", size: 7.5, fill: SOFT, weight: 600}),
      text(x + boxWidth / 2, 94, pretty(value), {anchor: "middle", size: boxWidth < 100 ? 14 : 18, weight: 800, fill: numeric !== undefined && numeric < 0 ? RED : BRAND}),
      text(x + boxWidth / 2, 112, output.unit && output.unit !== "1" ? output.unit : "", {anchor: "middle", size: 7.5, fill: SOFT}),
    );
  });
  if (picked.length === 0) {
    scene.push(text(160, 100, "Computed output is shown in the table.", {anchor: "middle", size: 9, fill: SOFT}));
  }
  scene.push({
    type: "rect",
    x: 10,
    y: 136,
    w: 300,
    h: 44,
    fill: INK,
    rx: 7,
  });
  const equation = options.equation ?? "model equation";
  scene.push(text(160, 155, equation.slice(0, 78), {anchor: "middle", size: 8, fill: "#FFFFFF", weight: 600}));
  scene.push(text(160, 171, "Computed by the A2S runtime", {anchor: "middle", size: 7, fill: "#A9C4D6"}));
  return scene;
}

export function diagramScene(title: string, equation: string, labels: string[]): SceneNode[] {
  const scene: SceneNode[] = [
    {type: "rect", x: 0, y: 0, w: W, h: H, fill: "#FFFFFF"},
    {type: "circle", cx: 160, cy: 88, r: 46, fill: "#EAF7F5", stroke: BRAND},
    text(160, 22, title.slice(0, 46), {anchor: "middle", size: 10, weight: 700, fill: INK}),
    text(160, 92, equation.slice(0, 26), {anchor: "middle", size: 10, weight: 700, fill: BRAND}),
  ];
  labels.slice(0, 6).forEach((label, index) => {
    const angle = (index / Math.max(1, Math.min(6, labels.length))) * Math.PI * 2 - Math.PI / 2;
    const x = 160 + Math.cos(angle) * 92;
    const y = 88 + Math.sin(angle) * 66;
    scene.push(
      {type: "line", x1: 160 + Math.cos(angle) * 46, y1: 88 + Math.sin(angle) * 46, x2: x, y2: y, stroke: LINE, width: 1},
      {type: "circle", cx: x, cy: y, r: 3, fill: index % 2 === 0 ? GREEN : BLUE},
      text(x, y - 7, label.slice(0, 16), {anchor: "middle", size: 7, fill: SOFT}),
    );
  });
  return scene;
}

export function buildVisualization(
  visualization: VisualizationSpec,
  series: SimulationSeries | undefined,
  values: Record<string, number | string | boolean>,
  outputs: OutputDefinition[],
  equation: string,
): SceneNode[] {
  if (visualization.kind === "diagram") {
    return diagramScene(visualization.title, equation, outputs.map((output) => output.label));
  }
  if (series && series.points.length > 0 && visualization.kind !== "value") {
    return chartScene(series, {
      title: visualization.title,
      kind: visualization.kind === "bar" || visualization.kind === "scatter" ? visualization.kind : "line",
      equation,
    });
  }
  return valueScene(values, outputs, {title: visualization.title, equation});
}
