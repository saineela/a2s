import type {SceneNode} from "../protocol/types";
import type {ConceptVisual, InputDefinition} from "./types";

/**
 * Visual motifs for concept explainers.
 *
 * A concept model is a short, playable picture, not a flowchart. The simulator
 * chooses one motif from this small set. Each motif uses shapes, a few short
 * labels and one value badge. Long part details stay in the lesson, never in
 * the drawing.
 */

const INK = "#102A43";
const SOFT = "#64748B";
const GRID = "#CBD5E1";
const WHITE = "#FFFFFF";

type Values = Record<string, number | string | boolean>;

const VISUALS: Record<ConceptVisual, true> = {
  layers: true,
  machine: true,
  flow: true,
  cycle: true,
  balance: true,
  orbit: true,
  wave: true,
  circuit: true,
  cell: true,
  bars: true,
  rocket: true,
  curve: true,
  generic: true,
};

/** Shared paths, so the live layer draws the same route as the still scene. */
export const CONCEPT_FLOW_PATH = "M28 154 C90 70 150 76 196 118 S276 176 292 86";
export const CONCEPT_CIRCUIT_PATH = "M80 70 H240 V160 H80 Z";

/** True when a reply names one of the supported motifs. */
export function isConceptVisual(value: unknown): value is ConceptVisual {
  return typeof value === "string" && Object.prototype.hasOwnProperty.call(VISUALS, value);
}

export type ConceptVisualOptions = {
  title: string;
  parts: Array<{label: string; detail: string}>;
  valueLabel: string;
  value: string;
  accent: string;
  visual: ConceptVisual;
  subject?: string;
  xKey?: string;
  values?: Values;
  inputs?: InputDefinition[];
};

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function cleanNumber(value: number, digits = 2): number {
  const factor = 10 ** digits;
  return Math.round(value * factor) / factor;
}

function text(
  x: number,
  y: number,
  value: string,
  options: {
    size?: number;
    fill?: string;
    anchor?: "start" | "middle" | "end";
    weight?: number;
  } = {},
): SceneNode {
  return {
    type: "text",
    x: cleanNumber(x, 1),
    y: cleanNumber(y, 1),
    text: value,
    size: options.size ?? 7,
    fill: options.fill ?? SOFT,
    anchor: options.anchor ?? "start",
    weight: options.weight ?? 600,
  };
}

function rect(
  x: number,
  y: number,
  w: number,
  h: number,
  rx: number,
  fill: string,
  stroke?: string,
  width?: number,
): SceneNode {
  return {type: "rect", x, y, w, h, rx, fill, stroke, width};
}

function circle(cx: number, cy: number, r: number, fill: string, stroke?: string, width?: number): SceneNode {
  return {type: "circle", cx, cy, r, fill, stroke, width};
}

function ellipse(
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  fill: string,
  stroke?: string,
  width?: number,
): SceneNode {
  return {type: "ellipse", cx, cy, rx, ry, fill, stroke, width};
}

function line(
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  stroke: string,
  width = 1,
  dash = false,
): SceneNode {
  return {type: "line", x1, y1, x2, y2, stroke, width, dash};
}

function path(d: string, stroke: string, width = 2, fill = "none", dash = false): SceneNode {
  return {type: "path", d, stroke, width, fill, dash};
}

function polyline(points: Array<[number, number]>, stroke: string, width = 2, dash = false): SceneNode {
  return {
    type: "polyline",
    points: points.map(([x, y]) => ({x, y})),
    stroke,
    width,
    dash,
  };
}

function polygon(
  points: Array<[number, number]>,
  fill: string,
  stroke?: string,
  width?: number,
): SceneNode {
  return {
    type: "polygon",
    points: points.map(([x, y]) => ({x, y})),
    fill,
    stroke,
    width,
  };
}

function arc(
  cx: number,
  cy: number,
  r: number,
  startAngle: number,
  endAngle: number,
  stroke: string,
  width = 1.5,
  dash = false,
): SceneNode {
  return {type: "arc", cx, cy, r, startAngle, endAngle, stroke, width, dash};
}

function group(id: string, children: SceneNode[], transform?: string): SceneNode {
  return {type: "group", id, children, transform};
}

function background(fill: string): SceneNode {
  return rect(0, 0, 320, 200, 10, fill);
}

const FILLER = new Set(["a", "an", "and", "for", "in", "of", "on", "the", "to", "with"]);

/** Keep a tag short and useful. Drop filler words before cutting words. */
function shortLabel(value: string, maxWords = 2): string {
  const words = value
    .trim()
    .replace(/[&/]+/g, " ")
    .split(/\s+/)
    .filter(Boolean);
  const useful = words.filter((word) => !FILLER.has(word.toLowerCase()));
  const source = useful.length ? useful : words;
  const picked: string[] = [];
  for (const word of source) {
    if (picked.length >= maxWords) break;
    const next = [...picked, word].join(" ");
    // A tag has room for about 20 small characters. The first word always
    // fits, because one long word is still clearer than an empty tag.
    if (picked.length > 0 && next.length > 20) break;
    picked.push(word);
  }
  return picked.join(" ") || source[0] || "Part";
}

function partLabel(options: ConceptVisualOptions, index: number, fallback: string): string {
  return shortLabel(options.parts[index]?.label ?? fallback, 2);
}

function tag(
  x: number,
  y: number,
  label: string,
  color: string,
  anchor: "start" | "end" = "start",
  dark = false,
): SceneNode {
  const clean = shortLabel(label, 2);
  return group(`tag-${clean.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`, [
    circle(anchor === "end" ? x - 4 : x, y - 3, 2.4, color),
    text(anchor === "end" ? x - 10 : x + 6, y, clean, {
      size: 7,
      fill: dark ? "#E2E8F0" : INK,
      anchor,
      weight: 700,
    }),
  ]);
}

function valueBadge(options: ConceptVisualOptions, dark = false, right = false): SceneNode {
  const full = `${options.valueLabel}: ${options.value}`;
  const content = full.length <= 30 ? full : options.value;
  const width = Math.max(66, Math.min(204, 14 + content.length * 4.5));
  const x = right ? 310 - width : 10;
  const fill = dark ? "#111C2E" : WHITE;
  const stroke = dark ? "#334155" : "#D7E3EA";
  return group("value-badge", [
    rect(x, 8, width, 22, 11, fill, stroke, 1),
    text(x + 9, 23, content, {
      size: content.length > 18 ? 7.5 : 8.5,
      fill: dark ? "#E2E8F0" : options.accent,
      weight: 800,
    }),
  ]);
}

/** 0 at the low end of the main control, 1 at the high end. */
export function conceptVisualLevel(
  inputs: InputDefinition[] | undefined,
  values: Values | undefined,
  xKey?: string,
): number {
  if (!inputs || !values) return 0.5;
  const numeric = inputs.filter(
    (input) => typeof input.min === "number" && typeof input.max === "number" && input.max > input.min,
  );
  const selected = numeric.find((input) => input.key === xKey) ?? numeric[0];
  if (!selected) return 0.5;
  const raw = Number(values[selected.key]);
  const min = Number(selected.min);
  const max = Number(selected.max);
  if (!Number.isFinite(raw) || !(max > min)) return 0.5;
  return clamp((raw - min) / (max - min), 0, 1);
}

/** Pick the motif that fits the words in the plan. */
export function pickConceptVisual(plan: {
  subject?: string;
  title?: string;
  question?: string;
  parts?: Array<{label: string}>;
}): ConceptVisual {
  const words = [plan.title, plan.question, ...(plan.parts ?? []).map((part) => part.label)]
    .join(" ")
    .toLowerCase();
  const has = (pattern: RegExp) => pattern.test(words);

  if (has(/\b(fossil|sediment|burial|strata|soil|rock layer|mineral)\b/)) return "layers";
  if (has(/\b(circuit|resistor|voltage|battery|current|electron|ohm|ampere)\b/)) return "circuit";
  if (has(/\b(rocket|launch|projectile|trajectory|missile)\b/)) return "rocket";
  if (has(/\b(orbit|planet|satellite|moon|gravity|solar system)\b/)) return "orbit";
  if (has(/\b(fridge|refriger|cool|compressor|condenser|engine|pump|motor|turbine|machine|heater|air condition)\b/)) {
    return "machine";
  }
  if (has(/\b(wave|sound|light|frequency|pitch|guitar|string|pendulum|oscillat|color|colour)\b/)) return "wave";
  if (has(/\b(balance|lever|force|weight|equilibrium|torque|pivot)\b/)) return "balance";
  if (has(/\b(cell|blood|plant|body|dna|bacteria|virus|enzyme|photosynth)\b/)) return "cell";
  if (has(/\b(sort|array|algorithm|search|comparison|data|graph)\b/)) return "bars";
  if (has(/\b(cycle|loop|water cycle|carbon cycle|nitrogen)\b/)) return "cycle";
  if (has(/\b(flow|heat|air|fluid|river|wind)\b/)) return "flow";
  if (has(/\b(graph|function|slope|derivative|curve|integral|equation)\b/)) return "curve";

  switch (plan.subject) {
    case "biology":
      return "cell";
    case "chemistry":
      return "flow";
    case "earth-space":
      return "orbit";
    case "computing":
      return "bars";
    case "mathematics":
      return "curve";
    default:
      return "generic";
  }
}

function layersScene(options: ConceptVisualOptions): SceneNode[] {
  const t = conceptVisualLevel(options.inputs, options.values, options.xKey);
  const shellY = 102 + t * 56;
  return [
    background("#EAF6FF"),
    group("visual-layers", [
      circle(292, 52, 10, "#FDE68A"),
      path("M0 68 Q40 60 80 68 T160 68 T240 68 T320 68 L320 200 L0 200 Z", "#D9C7A3", 1, "#D9C7A3"),
      path("M0 112 Q40 104 80 112 T160 112 T240 112 T320 112 L320 200 L0 200 Z", "#C2A878", 1, "#C2A878"),
      path("M0 154 Q40 146 80 154 T160 154 T240 154 T320 154 L320 200 L0 200 Z", "#A98B5F", 1, "#A98B5F"),
      line(0, 68, 320, 68, "#8B6B3F", 1.5),
      line(44, 72, 44, shellY - 12, options.accent, 2, true),
      polygon([[44, shellY - 8], [38, shellY - 18], [50, shellY - 18]], options.accent),
      group("fossil", [
        ellipse(166, shellY, 22, 13, "#F5E6C8", "#8B6B3F", 2),
        arc(166, shellY, 18, -2.6, -0.6, "#B08A55", 1.4),
        arc(166, shellY, 12, -2.6, -0.6, "#B08A55", 1.4),
        arc(166, shellY, 6, -2.6, -0.6, "#B08A55", 1.4),
        line(166, shellY - 13, 166, shellY + 13, "#8B6B3F", 1),
      ]),
      tag(16, 54, partLabel(options, 0, "Surface"), "#8B6B3F"),
      tag(56, 92, partLabel(options, 1, "Burial"), options.accent),
      tag(196, shellY, partLabel(options, 2, "Fossil"), "#8B6B3F"),
    ]),
    valueBadge(options, false, true),
  ];
}

function machineScene(options: ConceptVisualOptions): SceneNode[] {
  const t = conceptVisualLevel(options.inputs, options.values, options.xKey);
  const cold = t > 0.55 ? "#BFDBFE" : "#DBEAFE";
  const fanAngle = cleanNumber(t * 40, 1);
  return [
    background("#F1F7FF"),
    group("visual-machine", [
      rect(40, 30, 120, 144, 16, WHITE, INK, 2.5),
      rect(50, 44, 100, 82, 12, cold, "#93C5FD", 1.5),
      line(50, 86, 150, 86, "#93C5FD", 1.5),
      line(50, 104, 150, 104, "#93C5FD", 1.5),
      rect(146, 62, 5, 36, 2, INK),
      arc(100, 58, 30, 0.2, 2.9, "#60A5FA", 1.8),
      arc(100, 58, 22, 0.2, 2.9, "#60A5FA", 1.8),
      circle(70, 154, 12, "#94A3B8", INK, 2),
      path("M82 154 H104 V120", "#94A3B8", 2),
      polyline([[190, 56], [210, 76], [190, 96], [210, 116], [190, 136], [210, 156]], "#F97316", 3.5),
      ellipse(250, 86, 24, 24, WHITE, GRID, 1.5),
      group("fan-blades", [
        ellipse(250, 76, 5, 13, "#94A3B8"),
        ellipse(258, 92, 5, 13, "#94A3B8"),
        ellipse(242, 92, 5, 13, "#94A3B8"),
      ], `rotate(${fanAngle} 250 86)`),
      circle(250, 86, 5, INK),
      arc(276, 66, 10, -1.2, 1.2, "#FB923C", 2),
      arc(276, 96, 10, -1.2, 1.2, "#FB923C", 2),
      arc(276, 126, 10, -1.2, 1.2, "#FB923C", 2),
      line(160, 96, 190, 96, "#F97316", 2),
      polygon([[190, 96], [182, 91], [182, 101]], "#F97316"),
      tag(58, 24, partLabel(options, 0, "Evaporator"), "#60A5FA"),
      tag(42, 188, partLabel(options, 1, "Compressor"), "#94A3B8"),
      tag(206, 188, partLabel(options, 2, "Condenser"), "#F97316"),
    ]),
    valueBadge(options, false, true),
  ];
}

function flowScene(options: ConceptVisualOptions): SceneNode[] {
  const t = conceptVisualLevel(options.inputs, options.values, options.xKey);
  const warm = t > 0.5;
  const sourceR = 10 + t * 7;
  const outR = 12 + t * 8;
  return [
    background("#F0F9FF"),
    group("visual-flow", [
      path(CONCEPT_FLOW_PATH, GRID, 20),
      path(CONCEPT_FLOW_PATH, warm ? "#F97316" : "#38BDF8", 12),
      circle(34, 154, sourceR, "#F59E0B", INK, 2),
      ellipse(286, 86, outR + 8, outR + 8, "#BAE6FD"),
      circle(286, 86, outR, "#0EA5E9", INK, 2),
      circle(98, 106, 4, WHITE),
      circle(150, 92, 4, WHITE),
      circle(214, 132, 4, WHITE),
      circle(252, 144, 4, WHITE),
      tag(16, 126, partLabel(options, 0, "Source"), "#F59E0B"),
      tag(152, 54, partLabel(options, 1, "Flow"), warm ? "#F97316" : "#38BDF8"),
      tag(268, 126, partLabel(options, 2, "Out"), "#0EA5E9", "end"),
    ]),
    valueBadge(options, false, false),
  ];
}

function cycleScene(options: ConceptVisualOptions): SceneNode[] {
  const t = conceptVisualLevel(options.inputs, options.values, options.xKey);
  const ring = "M160 52 A58 58 0 1 1 160 168 A58 58 0 1 1 160 52";
  const content = options.value;
  return [
    background("#F0FDF4"),
    group("visual-cycle", [
      path(ring, GRID, 12),
      path(ring, options.accent, 2, "none", true),
      polygon([[160, 44], [154, 54], [166, 54]], options.accent),
      polygon([[218, 160], [206, 158], [212, 170]], options.accent),
      polygon([[102, 160], [114, 158], [108, 170]], options.accent),
      circle(160, 52, 19, WHITE, options.accent, 2),
      circle(218, 164, 19, WHITE, options.accent, 2),
      circle(102, 164, 19, WHITE, options.accent, 2),
      ellipse(160, 108, 38, 26, WHITE, GRID, 1.5),
      text(160, 108, content, {size: content.length > 10 ? 10 : 13, fill: options.accent, anchor: "middle", weight: 800}),
      text(160, 122, shortLabel(options.valueLabel, 2), {size: 6.2, fill: SOFT, anchor: "middle", weight: 700}),
      text(160, 30, partLabel(options, 0, "Step"), {size: 6.5, fill: INK, anchor: "middle", weight: 700}),
      text(232, 190, partLabel(options, 1, "Step"), {size: 6.5, fill: INK, anchor: "middle", weight: 700}),
      text(86, 190, partLabel(options, 2, "Step"), {size: 6.5, fill: INK, anchor: "middle", weight: 700}),
      circle(160 + Math.cos(t * Math.PI * 2) * 58, 110 + Math.sin(t * Math.PI * 2) * 58, 5, options.accent),
    ]),
  ];
}

function balanceScene(options: ConceptVisualOptions): SceneNode[] {
  const t = conceptVisualLevel(options.inputs, options.values, options.xKey);
  const angle = cleanNumber((t - 0.5) * 18, 1);
  return [
    background("#FFF7ED"),
    group("visual-balance", [
      ellipse(160, 174, 58, 6, "#FDE68A"),
      polygon([[145, 170], [175, 170], [160, 130]], "#CBD5E1", INK, 2),
      line(40, 170, 280, 170, "#E7E5E4", 2),
      arc(160, 130, 96, Math.PI * 0.12, Math.PI * 0.88, GRID, 1.2, true),
      group("beam", [
        line(58, 130, 262, 130, INK, 5),
        circle(58, 130, 16, "#F59E0B", INK, 2),
        circle(262, 130, 22, "#38BDF8", INK, 2),
        line(58, 130, 58, 146, INK, 2),
        line(262, 130, 262, 152, INK, 2),
      ], `rotate(${angle} 160 130)`),
      tag(16, 112, partLabel(options, 0, "Load"), "#F59E0B"),
      tag(304, 112, partLabel(options, 1, "Effort"), "#38BDF8", "end"),
      tag(160, 190, partLabel(options, 2, "Balance"), INK),
    ]),
    valueBadge(options, false, false),
  ];
}

function orbitScene(options: ConceptVisualOptions): SceneNode[] {
  const t = conceptVisualLevel(options.inputs, options.values, options.xKey);
  const angle = t * Math.PI * 2;
  const moonX = 160 + Math.cos(angle) * 112;
  const moonY = 104 + Math.sin(angle) * 56;
  const stars: SceneNode[] = [
    [34, 24], [92, 52], [142, 20], [214, 36], [268, 18], [294, 66], [56, 174], [120, 184], [236, 180], [292, 146],
  ].map(([x, y]) => circle(x, y, 1.4, "#E2E8F0"));
  return [
    background("#0B1220"),
    group("visual-orbit", [
      ...stars,
      ellipse(160, 104, 112, 56, "none", "#334155", 1.2),
      circle(160, 104, 28, "#38BDF8", "#93C5FD", 2),
      ellipse(150, 94, 10, 6, "#BAE6FD"),
      arc(160, 104, 38, 0.2, 2.8, "#60A5FA", 1.5),
      group("moon", [
        circle(moonX, moonY, 8, "#E2E8F0", "#94A3B8", 1.5),
        rect(moonX - 18, moonY - 3, 8, 6, 1, "#38BDF8"),
        rect(moonX + 10, moonY - 3, 8, 6, 1, "#38BDF8"),
      ]),
      tag(118, 160, partLabel(options, 0, "Planet"), "#93C5FD", "start", true),
      tag(232, 62, partLabel(options, 1, "Moon"), "#E2E8F0", "start", true),
      tag(24, 188, partLabel(options, 2, "Gravity"), "#94A3B8", "start", true),
    ]),
    valueBadge(options, true, false),
  ];
}

function waveScene(options: ConceptVisualOptions): SceneNode[] {
  const t = conceptVisualLevel(options.inputs, options.values, options.xKey);
  const amplitude = 22 + t * 44;
  const points = Array.from({length: 61}, (_, index) => {
    const x = 20 + index * 4.7;
    const y = 120 - Math.sin((index / 60) * Math.PI * 4) * amplitude;
    return `${index === 0 ? "M" : "L"}${cleanNumber(x, 1)},${cleanNumber(y, 1)}`;
  }).join(" ");
  const dotX = 160;
  const dotY = 120 - Math.sin(((dotX - 20) / 282) * Math.PI * 4) * amplitude;
  return [
    background("#F5F3FF"),
    group("visual-wave", [
      line(18, 120, 302, 120, GRID, 1, true),
      path(points, options.accent, 3),
      path(points, "#C4B5FD", 1.5, "none", true),
      ellipse(dotX, dotY, 12, 12, "#EDE9FE"),
      circle(dotX, dotY, 6, options.accent, WHITE, 2),
      tag(24, 50, partLabel(options, 0, "Crest"), options.accent),
      tag(24, 190, partLabel(options, 1, "Trough"), "#8B5CF6"),
      tag(296, 150, partLabel(options, 2, "Wave"), SOFT, "end"),
    ]),
    valueBadge(options, false, true),
  ];
}

function circuitScene(options: ConceptVisualOptions): SceneNode[] {
  const t = conceptVisualLevel(options.inputs, options.values, options.xKey);
  const lamp = t > 0.5 ? "#FDE68A" : "#FEF3C7";
  return [
    background("#F8FAFC"),
    group("visual-circuit", [
      path(CONCEPT_CIRCUIT_PATH, GRID, 10),
      path(CONCEPT_CIRCUIT_PATH, "#0F9B8E", 2, "none", true),
      rect(68, 100, 24, 34, 4, WHITE, INK, 2),
      line(74, 108, 86, 108, INK, 2),
      line(78, 118, 82, 118, INK, 2),
      ellipse(160, 70, 22 + t * 8, 22 + t * 8, "#FEF3C7"),
      circle(160, 70, 12 + t * 5, lamp, INK, 2),
      path("M154 70 L158 64 L162 76 L166 70", INK, 1.8),
      polygon([[240, 104], [232, 112], [248, 112], [240, 120], [232, 128], [248, 128], [240, 136]], WHITE, INK, 1.5),
      circle(80, 70, 3, "#0F9B8E"),
      circle(240, 70, 3, "#0F9B8E"),
      tag(36, 92, partLabel(options, 0, "Battery"), "#0F9B8E"),
      tag(160, 42, partLabel(options, 1, "Lamp"), "#D97706"),
      tag(240, 180, partLabel(options, 2, "Load"), INK, "end"),
    ]),
    valueBadge(options, false, false),
  ];
}

function cellScene(options: ConceptVisualOptions): SceneNode[] {
  const t = conceptVisualLevel(options.inputs, options.values, options.xKey);
  const particles = Array.from({length: 4 + Math.round(t * 4)}, (_, index) => {
    const x = 105 + ((index * 37) % 110);
    const y = 78 + ((index * 29) % 72);
    return circle(x, y, 3.4, "#16A34A");
  });
  return [
    background("#F0FDF4"),
    group("visual-cell", [
      ellipse(160, 104, 96, 68, "#DCFCE7", "#16A34A", 3),
      arc(160, 104, 82, -2.8, -0.4, "#86EFAC", 2),
      circle(160, 96, 24, "#86EFAC", "#16A34A", 2),
      ellipse(126, 136, 13, 6, "#4ADE80", "#16A34A", 1.5),
      ellipse(194, 132, 13, 6, "#4ADE80", "#16A34A", 1.5),
      ellipse(112, 82, 11, 5, "#4ADE80", "#16A34A", 1.5),
      ...particles,
      tag(32, 52, partLabel(options, 0, "Cell"), "#16A34A"),
      tag(190, 70, partLabel(options, 1, "Nucleus"), "#15803D"),
      tag(36, 184, partLabel(options, 2, "Cell body"), "#15803D"),
    ]),
    valueBadge(options, false, true),
  ];
}

function barsScene(options: ConceptVisualOptions): SceneNode[] {
  const t = conceptVisualLevel(options.inputs, options.values, options.xKey);
  const heights = [0.35, 0.55, 0.75, 0.5, 0.9, 0.65, 0.8, 0.45];
  const active = Math.min(heights.length - 1, Math.round(t * (heights.length - 1)));
  return [
    background("#F8FAFC"),
    group("visual-bars", [
      line(32, 170, 288, 170, GRID, 1.5),
      ...heights.map((height, index) => {
        const x = 42 + index * 30;
        const barHeight = 24 + height * 110;
        return rect(x, 170 - barHeight, 18, barHeight, 4, index === active ? options.accent : "#0F9B8E");
      }),
      polygon([[42 + active * 30 + 9, 36], [34 + active * 30 + 9, 26], [50 + active * 30 + 9, 26]], options.accent),
      tag(32, 188, partLabel(options, 0, "Low"), "#0F9B8E"),
      tag(288, 188, partLabel(options, 1, "High"), options.accent, "end"),
      tag(160, 20, partLabel(options, 2, "Step"), INK),
    ]),
    valueBadge(options, false, false),
  ];
}

function rocketScene(options: ConceptVisualOptions): SceneNode[] {
  const t = conceptVisualLevel(options.inputs, options.values, options.xKey);
  const x = 52 + t * 190;
  const y = 164 - t * 110;
  const stars: SceneNode[] = [
    [28, 34], [80, 66], [134, 28], [200, 52], [260, 24], [294, 80], [50, 130], [284, 150], [230, 178],
  ].map(([sx, sy]) => circle(sx, sy, 1.5, "#E2E8F0"));
  return [
    background("#0B1220"),
    group("visual-rocket", [
      ...stars,
      path("M40 176 Q120 80 250 44", "#38BDF8", 1.4, "none", true),
      circle(280, 170, 22, "#1D4ED8", "#60A5FA", 1.5),
      group("rocket", [
        polygon([[0, -20], [12, 8], [0, 16], [-12, 8]], "#E2E8F0", "#94A3B8", 1.5),
        polygon([[0, 16], [7, 28], [0, 24], [-7, 28]], "#F97316"),
        circle(0, -4, 4, "#38BDF8", INK, 1),
      ], `translate(${cleanNumber(x, 1)} ${cleanNumber(y, 1)}) rotate(-35)`),
      tag(28, 24, partLabel(options, 0, "Launch"), "#93C5FD", "start", true),
      tag(250, 128, partLabel(options, 1, "Orbit"), "#60A5FA", "end", true),
      tag(28, 190, partLabel(options, 2, "Gravity"), "#94A3B8", "start", true),
    ]),
    valueBadge(options, true, true),
  ];
}

function curveScene(options: ConceptVisualOptions): SceneNode[] {
  const t = conceptVisualLevel(options.inputs, options.values, options.xKey);
  const points = Array.from({length: 31}, (_, index) => {
    const x = 40 + index * 8;
    const y = 164 - Math.pow(index / 30, 2) * 112;
    return `${index === 0 ? "M" : "L"}${x},${cleanNumber(y, 1)}`;
  }).join(" ");
  const dotX = 40 + t * 240;
  const dotY = 164 - Math.pow((dotX - 40) / 240, 2) * 112;
  return [
    background("#FFFDF8"),
    group("visual-curve", [
      line(40, 30, 40, 170, GRID, 1.2),
      line(40, 170, 288, 170, GRID, 1.2),
      path(points, options.accent, 3),
      ellipse(dotX, dotY, 11, 11, "#FEF3C7"),
      circle(dotX, dotY, 5.5, options.accent, WHITE, 2),
      tag(44, 24, partLabel(options, 0, "Input"), SOFT),
      tag(284, 110, partLabel(options, 1, "Output"), options.accent, "end"),
      tag(160, 190, partLabel(options, 2, "Curve"), INK),
    ]),
    valueBadge(options, false, true),
  ];
}

function genericScene(options: ConceptVisualOptions): SceneNode[] {
  const subject = options.subject ?? "physics";
  const t = conceptVisualLevel(options.inputs, options.values, options.xKey);
  const cx = 160;
  const cy = 104;
  let icon: SceneNode[] = [];
  if (subject === "chemistry") {
    icon = [
      path("M140 58 L140 88 L120 142 Q118 156 134 156 L186 156 Q202 156 200 142 L180 88 L180 58 Z", "#0D9488", 2, "#CCFBF1"),
      line(134, 58, 186, 58, "#0D9488", 2),
      circle(142, 124, 4, "#14B8A6"),
      circle(162, 136, 3, "#14B8A6"),
      circle(178, 116, 5, "#14B8A6"),
    ];
  } else if (subject === "biology") {
    icon = [
      path("M112 152 Q112 66 206 56 Q216 142 126 152 Z", "#16A34A", 2, "#DCFCE7"),
      path("M126 146 Q158 112 200 66", "#15803D", 1.5),
      path("M142 128 Q166 116 184 104", "#15803D", 1.2),
    ];
  } else if (subject === "mathematics") {
    icon = [
      line(108, 148, 108, 54, GRID, 1.2),
      line(108, 148, 218, 148, GRID, 1.2),
      path("M112 136 Q150 46 212 92", "#7C3AED", 2.5),
      circle(174, 78, 4, "#7C3AED"),
    ];
  } else if (subject === "earth-space") {
    icon = [
      circle(160, 104, 38, "#38BDF8", "#1D4ED8", 2),
      ellipse(160, 104, 58, 14, "none", "#93C5FD", 2),
      ellipse(148, 92, 9, 5, "#BAE6FD"),
    ];
  } else if (subject === "computing") {
    icon = [
      path("M138 78 L112 104 L138 130", "#EA580C", 4),
      path("M182 78 L208 104 L182 130", "#EA580C", 4),
      line(170, 66, 150, 142, "#F97316", 3),
    ];
  } else {
    icon = [
      group("atom-ring", [ellipse(cx, cy, 52, 20, "none", "#60A5FA", 2)]),
      group("atom-ring-2", [ellipse(cx, cy, 52, 20, "none", "#60A5FA", 2)], `rotate(60 ${cx} ${cy})`),
      group("atom-ring-3", [ellipse(cx, cy, 52, 20, "none", "#60A5FA", 2)], `rotate(120 ${cx} ${cy})`),
      circle(cx, cy, 12, options.accent),
      circle(cx - 3, cy - 3, 3, WHITE),
    ];
  }
  return [
    background("#F8FBFF"),
    group("visual-generic", [
      circle(cx, cy, 72, "#EFF6FF"),
      ...icon,
      circle(
        cx + Math.cos(t * Math.PI * 2) * 60,
        cy + Math.sin(t * Math.PI * 2) * 60,
        4,
        options.accent,
      ),
      tag(28, 42, partLabel(options, 0, "Idea"), options.accent),
      tag(292, 62, partLabel(options, 1, "Change"), SOFT, "end"),
      tag(28, 184, partLabel(options, 2, "Result"), INK),
    ]),
    valueBadge(options, false, true),
  ];
}

export function conceptVisualScene(options: ConceptVisualOptions): SceneNode[] {
  switch (options.visual) {
    case "layers":
      return layersScene(options);
    case "machine":
      return machineScene(options);
    case "flow":
      return flowScene(options);
    case "cycle":
      return cycleScene(options);
    case "balance":
      return balanceScene(options);
    case "orbit":
      return orbitScene(options);
    case "wave":
      return waveScene(options);
    case "circuit":
      return circuitScene(options);
    case "cell":
      return cellScene(options);
    case "bars":
      return barsScene(options);
    case "rocket":
      return rocketScene(options);
    case "curve":
      return curveScene(options);
    default:
      return genericScene(options);
  }
}
