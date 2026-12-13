import type {Observation, SceneNode, SimulationResult, SimulationSpec} from "../protocol/types";
import {mixChemicals, type MixResult} from "../chemistry";
import {
  BLUE,
  BRAND,
  GREEN,
  INK,
  LINE,
  RED,
  SOFT,
  baseResult,
  clamp,
  fmt,
  paramNumber,
  paramString,
  round,
  text,
} from "./shared";

function beaker(x: number, y: number, w: number, h: number, color: string, fillFrom = 0.42): SceneNode[] {
  const liquidY = y + h * fillFrom;
  return [
    {type: "rect", x, y, w, h, fill: "#FFFFFF", stroke: INK, rx: 6},
    {type: "rect", x: x + 3, y: liquidY, w: w - 6, h: y + h - liquidY - 3, fill: color, rx: 3},
    {type: "line", x1: x + 3, y1: liquidY, x2: x + w - 3, y2: liquidY, stroke: "#FFFFFF", width: 1},
  ];
}

function mixtureScene(mix: MixResult): SceneNode[] {
  const center = beaker(118, 38, 84, 120, mix.color, 0.34);
  const nodes: SceneNode[] = [
    {type: "rect", x: 0, y: 0, w: 320, h: 200, fill: "#FFFFFF"},
    ...beaker(18, 62, 58, 84, mix.a.color, 0.45),
    ...beaker(244, 62, 58, 84, mix.b.color, 0.45),
    ...center,
    {type: "line", x1: 78, y1: 96, x2: 112, y2: 96, stroke: LINE, width: 2},
    {type: "path", d: "M 108 92 L 114 96 L 108 100", stroke: LINE, width: 2, fill: "none"},
    {type: "line", x1: 242, y1: 96, x2: 208, y2: 96, stroke: LINE, width: 2},
    {type: "path", d: "M 212 92 L 206 96 L 212 100", stroke: LINE, width: 2, fill: "none"},
    text(47, 158, mix.a.formula, {size: 8, fill: SOFT, anchor: "middle", weight: 700}),
    text(273, 158, mix.b.formula, {size: 8, fill: SOFT, anchor: "middle", weight: 700}),
    text(160, 30, mix.reaction ? mix.reaction.name : "Mixture", {
      size: 9,
      fill: INK,
      anchor: "middle",
      weight: 700,
    }),
  ];

  if (mix.gas) {
    const bubbles = [
      [132, 112, 3],
      [148, 98, 2.5],
      [170, 120, 3.5],
      [184, 90, 2],
      [140, 138, 2.5],
      [178, 144, 3],
      [156, 74, 2],
      [192, 110, 2.5],
    ];
    for (const [cx, cy, r] of bubbles) {
      nodes.push({type: "circle", cx, cy, r, fill: "#FFFFFF", stroke: BLUE});
    }
    nodes.push(text(160, 174, `${mix.gas} bubbles`, {size: 8, fill: BLUE, anchor: "middle", weight: 700}));
  } else if (mix.precipitate) {
    const dots = [
      [128, 150],
      [140, 154],
      [152, 148],
      [164, 153],
      [176, 149],
      [188, 154],
      [134, 143],
      [158, 144],
      [184, 144],
      [146, 159],
    ];
    for (const [cx, cy] of dots) {
      nodes.push({type: "circle", cx, cy, r: 2.6, fill: "#FFFFFF", stroke: INK});
    }
    nodes.push(text(160, 174, `${mix.precipitate} precipitate`, {size: 8, fill: INK, anchor: "middle", weight: 700}));
  } else {
    nodes.push(text(160, 174, "clear mixture", {size: 8, fill: SOFT, anchor: "middle"}));
  }

  if (mix.ph !== undefined) {
    nodes.push(
      {type: "rect", x: 232, y: 28, w: 58, h: 22, fill: "#F7FAFC", stroke: LINE, rx: 5},
      text(261, 43, `pH ${fmt(mix.ph, 2)}`, {size: 9, fill: mix.ph < 6.5 ? RED : mix.ph > 7.5 ? BLUE : GREEN, anchor: "middle", weight: 700}),
    );
  }

  return nodes;
}

/** Chemistry: mix two named chemicals. */
export function runReaction(spec: SimulationSpec): SimulationResult {
  const chemicalA = paramString(spec, "chemicalA", "vinegar");
  const chemicalB = paramString(spec, "chemicalB", "baking_soda");
  const amountA = typeof spec.params.amountA === "number" ? Number(spec.params.amountA) : undefined;
  const amountB = typeof spec.params.amountB === "number" ? Number(spec.params.amountB) : undefined;
  const volume = paramNumber(spec, "volume", 0.1);

  const mix = mixChemicals({chemicalA, chemicalB, amountA, amountB, volume});
  const observations: Observation[] = [...mix.observations];
  if (mix.temperature !== "little change" && !observations.some((observation) => observation.kind === "heat")) {
    observations.push({
      kind: "heat",
      label: mix.temperature === "warmer" ? "The mixture warms up" : "The mixture cools down",
      detail:
        mix.temperature === "warmer"
          ? "The reaction gives out energy to its surroundings."
          : "The reaction takes in energy from its surroundings.",
    });
  }

  const values: Record<string, number | string | boolean> = {
    ...mix.values,
    assumptions: "Amounts are moles. pH assumes the stated volume.",
  };

  let goalMet: boolean | undefined;
  if (spec.goal?.target !== undefined && mix.ph !== undefined) {
    goalMet = Math.abs(mix.ph - spec.goal.target) <= 0.25;
  }

  return baseResult({
    spec,
    headline: mix.headline,
    summary: mix.summary,
    values,
    observations,
    scene: mixtureScene(mix),
    equation: mix.equation,
    safety: mix.safety,
    explanation: mix.explanation,
    misconceptions: [
      "A reaction does not always make a gas or a solid. Neutralisation can look unchanged.",
      "The excess reagent is not the limiting reagent. The limiting reagent runs out first.",
      "A catalyst speeds a reaction but is not used up in the overall change.",
    ],
    goalMet,
  });
}

/** Chemistry: dilution with C₁V₁ = C₂V₂. */
export function runSolution(spec: SimulationSpec): SimulationResult {
  const stockConcentration = Math.max(0, paramNumber(spec, "stockConcentration", 1));
  const stockVolume = Math.max(0.1, paramNumber(spec, "stockVolume", 25));
  const addedVolume = Math.max(0, paramNumber(spec, "addedVolume", 75));
  const solute = paramString(spec, "solute", "solute");
  const finalVolume = stockVolume + addedVolume;
  const finalConcentration = (stockConcentration * stockVolume) / finalVolume;
  const dilutionFactor = stockConcentration > 0 ? stockConcentration / finalConcentration : 1;
  const moles = stockConcentration * (stockVolume / 1000);

  const color = solute.toLowerCase().includes("copper") ? "#2F80C9" : "#8FD3E8";
  const strength = clamp(finalConcentration / Math.max(stockConcentration, 0.0001), 0.2, 1);
  const pale = `rgba(47, 128, 201, ${0.18 + strength * 0.7})`;

  const scene: SceneNode[] = [
    {type: "rect", x: 0, y: 0, w: 320, h: 200, fill: "#FFFFFF"},
    ...beaker(40, 56, 76, 96, color, 0.4),
    text(78, 168, `${fmt(stockConcentration)} M`, {size: 9, fill: INK, anchor: "middle", weight: 700}),
    text(78, 180, `${fmt(stockVolume, 0)} mL stock`, {size: 8, fill: SOFT, anchor: "middle"}),
    {type: "line", x1: 126, y1: 104, x2: 168, y2: 104, stroke: LINE, width: 2},
    {type: "path", d: "M 164 100 L 170 104 L 164 108", stroke: LINE, width: 2, fill: "none"},
    {type: "rect", x: 190, y: 46, w: 96, h: 116, fill: "#FFFFFF", stroke: INK, rx: 8},
    {type: "rect", x: 194, y: 88, w: 88, h: 70, fill: pale, rx: 4},
    {type: "line", x1: 194, y1: 88, x2: 282, y2: 88, stroke: "#FFFFFF", width: 1},
    text(238, 174, `${fmt(finalConcentration, 3)} M`, {size: 11, fill: BRAND, anchor: "middle", weight: 800}),
    text(238, 185, `${fmt(addedVolume, 0)} mL water added`, {size: 8, fill: SOFT, anchor: "middle"}),
    text(160, 24, `Dilution of ${solute}`, {size: 10, fill: INK, anchor: "middle", weight: 700}),
  ];

  return baseResult({
    spec,
    headline: `The concentration falls to ${fmt(finalConcentration, 3)} M`,
    summary: `${fmt(stockVolume, 0)} mL of ${fmt(stockConcentration, 2)} M ${solute} mixed with ${fmt(addedVolume, 0)} mL of solvent gives ${fmt(finalVolume, 0)} mL at ${fmt(finalConcentration, 3)} M.`,
    values: {
      stockConcentration: round(stockConcentration, 4),
      stockVolume: round(stockVolume, 2),
      addedVolume: round(addedVolume, 2),
      finalVolume: round(finalVolume, 2),
      finalConcentration: round(finalConcentration, 5),
      dilutionFactor: round(dilutionFactor, 3),
      molesOfSolute: round(moles, 5),
    },
    observations: [
      {kind: "color", label: "Colour becomes paler", detail: "The same amount of solute is spread through more solvent."},
      {kind: "value", label: "Moles stay the same", detail: `The stock holds ${fmt(moles, 4)} mol of ${solute}.`},
    ],
    scene,
    equation: "C₁V₁ = C₂V₂",
    explanation:
      "Dilution adds solvent but not solute. The number of moles stays the same, so concentration falls in proportion to the volume increase.",
    misconceptions: [
      "Adding water does not change the amount of solute, only its concentration.",
      "The final concentration is not the average of the two volumes; use C₁V₁ = C₂V₂.",
    ],
    safety: ["Wear eye protection. Add concentrated solutions to water slowly, not the other way round."],
  });
}
