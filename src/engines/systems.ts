import type {SceneNode, SimulationResult, SimulationSpec} from "../protocol/types";
import {
  AMBER,
  BLUE,
  BRAND,
  GREEN,
  INK,
  LINE,
  SOFT,
  baseResult,
  clamp,
  fmt,
  paramNumber,
  paramString,
  round,
  text,
} from "./shared";

/** Logistic population growth with a carrying capacity. */
export function runPopulation(spec: SimulationSpec): SimulationResult {
  const initial = Math.max(1, paramNumber(spec, "initial", 10));
  const rate = paramNumber(spec, "growthRate", 0.4);
  const capacity = Math.max(initial, paramNumber(spec, "carryingCapacity", 500));
  const time = Math.max(1, paramNumber(spec, "time", 20));

  const logistic = (t: number) =>
    capacity / (1 + ((capacity - initial) / initial) * Math.exp(-rate * t));
  const final = logistic(time);
  const points = Array.from({length: 60}, (_, index) => {
    const t = (time * index) / 59;
    return {x: t, y: logistic(t)};
  });
  const maxGrowth = (rate * capacity) / 4;
  const doubling = rate > 0 ? Math.log(2) / rate : Number.POSITIVE_INFINITY;

  const scene: SceneNode[] = [
    ...chartNodes(points, {xMax: time, yMax: capacity * 1.05, xLabel: "time", yLabel: "population"}),
    text(160, 20, `K = ${fmt(capacity, 0)}`, {size: 9, fill: SOFT, anchor: "middle"}),
  ];

  return baseResult({
    spec,
    headline: `The population settles near ${fmt(final, 0)}`,
    summary: `Starting at ${fmt(initial, 0)} with growth rate ${fmt(rate, 2)}, the logistic curve reaches ${fmt(final, 0)} of a carrying capacity of ${fmt(capacity, 0)} after ${fmt(time, 0)} time units.`,
    values: {
      initial: round(initial, 0),
      final: round(final, 0),
      carryingCapacity: round(capacity, 0),
      growthRate: round(rate, 3),
      fractionOfCapacity: round(final / capacity, 3),
      maximumGrowthPerStep: round(maxGrowth, 2),
      doublingTime: Number.isFinite(doubling) ? round(doubling, 2) : "no growth",
    },
    observations: [
      {kind: "motion", label: "S-shaped growth", detail: "Growth is fast in the middle and slows as the population nears the carrying capacity."},
      {kind: "value", label: "Final population", detail: `${fmt(final, 0)} after ${fmt(time, 0)} time units.`},
    ],
    series: {xLabel: "time", yLabel: "population", points},
    scene,
    explanation:
      "In the logistic model, births rise with population but deaths and competition rise faster as resources fill. Growth is fastest at half the carrying capacity.",
    misconceptions: [
      "Exponential growth cannot continue forever in a finite environment.",
      "The carrying capacity is not a hard wall; populations can overshoot and then fall.",
    ],
  });
}

/** A quadratic function, its roots and its vertex. */
export function runFunction(spec: SimulationSpec): SimulationResult {
  const a = paramNumber(spec, "a", 1);
  const b = paramNumber(spec, "b", -2);
  const c = paramNumber(spec, "c", -1);
  const xMin = paramNumber(spec, "xMin", -5);
  const xMax = paramNumber(spec, "xMax", 5);
  const evaluate = (x: number) => a * x * x + b * x + c;

  const points = Array.from({length: 80}, (_, index) => {
    const x = xMin + ((xMax - xMin) * index) / 79;
    return {x, y: evaluate(x)};
  });
  const yValues = points.map((point) => point.y);
  const yMin = Math.min(...yValues, 0);
  const yMax = Math.max(...yValues, 0);
  const discriminant = b * b - 4 * a * c;
  const vertexX = a === 0 ? Number.NaN : -b / (2 * a);
  const vertexY = a === 0 ? Number.NaN : evaluate(vertexX);
  let roots: number[] = [];
  if (a === 0) {
    roots = b === 0 ? [] : [-c / b];
  } else if (discriminant > 0) {
    roots = [(-b - Math.sqrt(discriminant)) / (2 * a), (-b + Math.sqrt(discriminant)) / (2 * a)].sort(
      (left, right) => left - right,
    );
  } else if (Math.abs(discriminant) < 1e-9) {
    roots = [-b / (2 * a)];
  }

  const scene: SceneNode[] = [
    ...chartNodes(points, {
      xMin,
      xMax,
      yMin: yMin - 1,
      yMax: yMax + 1,
      xLabel: "x",
      yLabel: "y",
      color: BRAND,
    }),
    text(160, 18, `y = ${fmt(a, 1)}x² ${b < 0 ? "−" : "+"} ${fmt(Math.abs(b), 1)}x ${c < 0 ? "−" : "+"} ${fmt(Math.abs(c), 1)}`, {
      size: 9,
      fill: INK,
      anchor: "middle",
      weight: 700,
    }),
  ];

  return baseResult({
    spec,
    headline:
      roots.length === 0
        ? "The curve never crosses y = 0"
        : roots.length === 1
          ? `One root at x = ${fmt(roots[0])}`
          : `Roots at x = ${fmt(roots[0])} and x = ${fmt(roots[1])}`,
    summary: `The curve opens ${a >= 0 ? "upward" : "downward"}. Its vertex is at (${fmt(vertexX)}, ${fmt(vertexY)}).`,
    values: {
      a: round(a, 3),
      b: round(b, 3),
      c: round(c, 3),
      discriminant: round(discriminant, 3),
      vertexX: Number.isNaN(vertexX) ? "none" : round(vertexX, 3),
      vertexY: Number.isNaN(vertexY) ? "none" : round(vertexY, 3),
      roots: roots.length > 0 ? roots.map((root) => round(root, 3)).join(", ") : "none",
      opens: a >= 0 ? "up" : "down",
    },
    observations: [
      {kind: "value", label: "Discriminant", detail: `b² − 4ac = ${fmt(discriminant)}. Its sign decides how many real roots exist.`},
      {kind: "motion", label: "Shape", detail: "The vertex is the turning point; the sign of a decides whether it is a minimum or a maximum."},
    ],
    series: {xLabel: "x", yLabel: "y", points},
    scene,
    explanation:
      "For y = ax² + bx + c, the vertex sits at x = −b/(2a). The discriminant b² − 4ac tells you whether the curve crosses the x-axis twice, once or never.",
    misconceptions: [
      "A quadratic always has two roots only when the discriminant is positive; it can have one or none.",
      "The vertex is not always at x = 0; only a symmetric curve with b = 0 has its vertex on the y-axis.",
    ],
  });
}

/** Selection sort over a short list, with inversion and comparison counts. */
export function runSorting(spec: SimulationSpec): SimulationResult {
  const raw = paramString(spec, "data", "5, 3, 8, 1, 4");
  const parsed = raw
    .split(/[,\s]+/)
    .map((value) => Number(value))
    .filter((value) => Number.isFinite(value))
    .slice(0, 8);
  const values = parsed.length >= 2 ? parsed : [5, 3, 8, 1, 4];

  let inversions = 0;
  for (let i = 0; i < values.length; i += 1) {
    for (let j = i + 1; j < values.length; j += 1) {
      if (values[i] > values[j]) inversions += 1;
    }
  }

  const working = [...values];
  let comparisons = 0;
  let swaps = 0;
  for (let i = 0; i < working.length; i += 1) {
    let min = i;
    for (let j = i + 1; j < working.length; j += 1) {
      comparisons += 1;
      if (working[j] < working[min]) min = j;
    }
    if (min !== i) {
      [working[i], working[min]] = [working[min], working[i]];
      swaps += 1;
    }
  }

  const max = Math.max(...values, 1);
  const barWidth = Math.min(34, 220 / values.length);
  const startX = 160 - (barWidth * values.length) / 2;
  const scene: SceneNode[] = [
    {type: "rect", x: 0, y: 0, w: 320, h: 200, fill: "#FFFFFF"},
    {type: "line", x1: 30, y1: 160, x2: 290, y2: 160, stroke: INK, width: 2},
  ];
  values.forEach((value, index) => {
    const height = clamp((value / max) * 110, 8, 110);
    const x = startX + index * barWidth + 3;
    scene.push(
      {type: "rect", x, y: 160 - height, w: barWidth - 6, h: height, fill: index === values.indexOf(Math.max(...values)) ? AMBER : BLUE, rx: 4},
      text(x + (barWidth - 6) / 2, 150 - height, `${value}`, {size: 8, fill: INK, anchor: "middle", weight: 700}),
    );
  });
  scene.push(text(160, 184, `sorted → ${working.join(", ")}`, {size: 9, fill: GREEN, anchor: "middle", weight: 700}));

  return baseResult({
    spec,
    headline: `${inversions} inversions in the list`,
    summary: `The list ${values.join(", ")} needs at least ${inversions} adjacent swaps. Selection sort used ${comparisons} comparisons and ${swaps} swaps.`,
    values: {
      length: values.length,
      inversions,
      comparisons,
      swaps,
      sorted: working.join(", "),
      quadraticCost: values.length ** 2,
    },
    observations: [
      {kind: "value", label: "Inversions", detail: `Each pair out of order is one inversion: ${inversions}.`},
      {kind: "motion", label: "Algorithm", detail: "Selection sort finds the smallest remaining item and moves it to the front."},
    ],
    scene,
    explanation:
      "An inversion is a pair (i, j) with i < j but a[i] > a[j]. Selection sort takes about n²/2 comparisons. The inversion count is a lower bound on adjacent swaps, not on arbitrary swaps.",
    misconceptions: [
      "Fewer swaps does not mean fewer comparisons; the two costs measure different work.",
      "A sorted list has zero inversions, but a list can have zero inversions only if it is sorted.",
    ],
  });
}

/** Radioactive decay or any process with a fixed half-life. */
export function runDecay(spec: SimulationSpec): SimulationResult {
  const initial = Math.max(0.001, paramNumber(spec, "initial", 100));
  const halfLife = Math.max(0.001, paramNumber(spec, "halfLife", 5));
  const time = Math.max(0, paramNumber(spec, "time", 20));
  const timeUnit = paramString(spec, "timeUnit", "time units");
  const amountUnit = paramString(spec, "amountUnit", "");
  const amountText = (value: number) =>
    amountUnit === "%" ? `${fmt(value)}%` : amountUnit ? `${fmt(value)} ${amountUnit}` : fmt(value);
  const remaining = initial * 0.5 ** (time / halfLife);
  const halfLives = time / halfLife;

  const points = Array.from({length: 60}, (_, index) => {
    const t = (time * 1.2 * index) / 59;
    return {x: t, y: initial * 0.5 ** (t / halfLife)};
  });

  const scene: SceneNode[] = [
    ...chartNodes(points, {
      xMin: 0,
      xMax: time * 1.2,
      yMin: 0,
      yMax: initial * 1.05,
      xLabel: `time (${timeUnit})`,
      yLabel: amountUnit ? `amount (${amountUnit})` : "amount",
    }),
    text(160, 18, `half-life = ${fmt(halfLife)} ${timeUnit}`, {size: 9, fill: SOFT, anchor: "middle"}),
  ];

  return baseResult({
    spec,
    headline: `${amountText(remaining)} remains after ${fmt(time)} ${timeUnit}`,
    summary: `A half-life of ${fmt(halfLife)} ${timeUnit}. After ${fmt(time)} ${timeUnit}, ${fmt(halfLives, 2)} half-lives leave ${amountText(remaining)}. That is ${fmt((remaining / initial) * 100, 1)}% of the original amount.`,
    values: {
      initial: round(initial, 3),
      remaining: round(remaining, 4),
      halfLife: round(halfLife, 3),
      time: round(time, 3),
      halfLives: round(halfLives, 3),
      fractionRemaining: round(remaining / initial, 4),
      amountUnit,
      timeUnit,
    },
    observations: [
      {kind: "value", label: "Half-life", detail: `Every ${fmt(halfLife)} ${timeUnit}, half of the remaining amount decays.`},
      {kind: "motion", label: "Exponential fall", detail: "The curve never reaches zero; it halves again and again."},
    ],
    series: {xLabel: "time", yLabel: "amount", points},
    scene,
    explanation:
      "After n half-lives, the remaining fraction is (1/2)^n. Half-life is a property of the substance, not of the starting amount.",
    misconceptions: [
      "After two half-lives, 25% remains, not 0%.",
      "Atoms do not age. Each atom has the same chance of decaying in any interval.",
    ],
  });
}

/** Local chart helper so systems engines do not need the series field for drawing. */
function chartNodes(
  points: Array<{x: number; y: number}>,
  options: {xMin?: number; xMax: number; yMin?: number; yMax: number; xLabel: string; yLabel: string; color?: string},
): SceneNode[] {
  const box = {x: 50, y: 28, w: 240, h: 124};
  const xMin = options.xMin ?? 0;
  const yMin = options.yMin ?? 0;
  const xRange = options.xMax - xMin || 1;
  const yRange = options.yMax - yMin || 1;
  const px = (x: number) => box.x + ((x - xMin) / xRange) * box.w;
  const py = (y: number) => box.y + box.h - ((y - yMin) / yRange) * box.h;
  const nodes: SceneNode[] = [
    {type: "rect", x: box.x, y: box.y, w: box.w, h: box.h, fill: "#FFFFFF", stroke: LINE, rx: 6},
  ];
  for (let index = 1; index <= 3; index += 1) {
    const y = box.y + (box.h * index) / 4;
    nodes.push({type: "line", x1: box.x, y1: y, x2: box.x + box.w, y2: y, stroke: "#E3EAF1", width: 1});
  }
  nodes.push(
    {type: "line", x1: box.x, y1: box.y + box.h, x2: box.x + box.w, y2: box.y + box.h, stroke: LINE, width: 1},
    {
      type: "polyline",
      points: points.map((point) => ({x: px(point.x), y: py(point.y)})),
      stroke: options.color ?? BLUE,
      width: 2,
    },
    text(box.x + box.w / 2, box.y + box.h + 16, options.xLabel, {size: 8, fill: SOFT, anchor: "middle"}),
    text(box.x - 6, box.y + 2, options.yLabel, {size: 8, fill: SOFT, anchor: "end"}),
  );
  return nodes;
}
