import {
  CHEMICALS,
  findChemical,
  mixChemicals,
  type Chemical,
} from "../chemistry";
import type {ModelDefinition, RunContext} from "./modelRegistry";

/**
 * A trusted mixing model built on the checked A2S reaction table.
 *
 * The table covers acid-base neutralisation, gas-forming reactions,
 * precipitation, metal displacement and indicators. When a pair is not in the
 * table, the model says so. It does not invent products.
 */

export const MIX_CHEMICALS_MODEL_ID = "chemistry.reactions.mix-two-chemicals";

function round(value: number, digits: number): number {
  const factor = 10 ** digits;
  return Math.round(value * factor) / factor;
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function findChemicalPart(part: string): Chemical | undefined {
  const direct = findChemical(part);
  if (direct) return direct;
  if (/\bacids?\b/i.test(part)) return findChemical("hydrochloric acid");
  if (/\bbases?\b/i.test(part)) return findChemical("sodium hydroxide");
  return undefined;
}

function noReaction(
  chemicalA: string,
  chemicalB: string,
  message: string,
  amountA: number,
  amountB: number,
): {
  values: Record<string, number | string | boolean>;
  headline: string;
  summary: string;
  observations: Array<{label: string; detail: string; kind?: string}>;
  warnings: string[];
  steps: number;
  iterations: number;
} {
  return {
    values: {
      reacted: false,
      equation: "No trusted reaction",
      products: "No new product",
      limitingReagent: "none",
      excessReagent: "none",
      pH: "not calculated",
      gas: "none",
      precipitate: "none",
      color: "#F0F7FA",
      chemicalA,
      chemicalB,
      formulaA: "",
      formulaB: "",
      amountA,
      amountB,
      temperature: "little change",
      observationSummary: "No reaction in the table",
    },
    headline: "No trusted reaction for this pair",
    summary: message,
    observations: [
      {
        label: "No reaction in the table",
        detail: "A2S does not invent products for a pair that is not in its checked reaction table.",
        kind: "none",
      },
    ],
    warnings: ["A2S does not invent products for an unknown pair."],
    steps: 1,
    iterations: 1,
  };
}

export const MIX_CHEMICALS_MODEL: ModelDefinition = {
  id: MIX_CHEMICALS_MODEL_ID,
  subject: "chemistry",
  subcategory: "reactions",
  family: "analytical",
  title: "Mix two chemicals",
  description:
    "Mix two named chemicals with the checked A2S reaction table. It reports the equation, products, limiting reagent, pH and observations.",
  equation: "limiting reagent = min(nA / a, nB / b)",
  solver: "analytical-expression",
  inputs: [
    {
      key: "chemicalA",
      label: "Chemical A",
      kind: "string",
      defaultValue: "vinegar",
      description: "A name or formula from the reaction table, such as vinegar or CH3COOH.",
      required: true,
    },
    {
      key: "chemicalB",
      label: "Chemical B",
      kind: "string",
      defaultValue: "baking soda",
      description: "A name or formula from the reaction table, such as baking soda or NaHCO3.",
      required: true,
    },
    {
      key: "amountA",
      label: "Amount of A",
      kind: "number",
      defaultValue: 0.1,
      unit: "mol",
      min: 0.0001,
      max: 10,
      step: 0.01,
      description: "Moles of chemical A.",
      required: true,
    },
    {
      key: "amountB",
      label: "Amount of B",
      kind: "number",
      defaultValue: 0.1,
      unit: "mol",
      min: 0.0001,
      max: 10,
      step: 0.01,
      description: "Moles of chemical B.",
      required: true,
    },
    {
      key: "volume",
      label: "Volume",
      kind: "number",
      defaultValue: 0.1,
      unit: "L",
      min: 0.001,
      max: 10,
      step: 0.01,
      description: "Total volume of the mixture. Used for the pH estimate.",
      required: true,
    },
  ],
  outputs: [
    {key: "equation", label: "Equation"},
    {key: "products", label: "Products"},
    {key: "limitingReagent", label: "Limiting reagent"},
    {key: "excessReagent", label: "Left over"},
    {key: "pH", label: "pH"},
    {key: "gas", label: "Gas"},
    {key: "precipitate", label: "Precipitate"},
  ],
  visualization: {
    kind: "value",
    title: "Reaction mixture",
  },
  assumptions: [
    "Both chemicals are in the checked A2S reaction table.",
    "Amounts are moles and the volume is the total mixture volume.",
    "The reaction goes to completion and the mixture is well stirred.",
  ],
  limitations: [
    "This is a teaching model, not a laboratory procedure.",
    "It does not predict products for a pair that is not in the table.",
    "The pH estimate assumes strong acid or base behaviour and ignores activity.",
  ],
  provenance: [
    {
      source: "A2S chemistry reaction table",
      note: "The same checked table used by the A2S chemistry presets.",
    },
  ],
  run: (inputs, context: RunContext) => {
    context.checkpoint(1);
    const chemicalA = String(inputs.chemicalA ?? "vinegar");
    const chemicalB = String(inputs.chemicalB ?? "baking soda");
    const amountA = Math.max(0.0001, Number(inputs.amountA) || 0.1);
    const amountB = Math.max(0.0001, Number(inputs.amountB) || 0.1);
    const volume = Math.max(0.001, Number(inputs.volume) || 0.1);

    try {
      const mix = mixChemicals({chemicalA, chemicalB, amountA, amountB, volume});
      return {
        values: {
          reacted: Boolean(mix.reaction),
          equation: mix.equation ?? "No equation in the table",
          products: mix.products,
          limitingReagent: String(mix.values.limitingReagent ?? "none"),
          excessReagent: String(mix.values.excessReagent ?? "none"),
          pH: mix.ph === undefined ? "not calculated" : round(mix.ph, 2),
          gas: mix.gas ?? "none",
          precipitate: mix.precipitate ?? "none",
          color: mix.color,
          chemicalA: mix.a.name,
          chemicalB: mix.b.name,
          formulaA: mix.a.formula,
          formulaB: mix.b.formula,
          amountA: mix.amountA,
          amountB: mix.amountB,
          temperature: mix.temperature,
          observationSummary: mix.observations.map((item) => item.label).join(" · "),
        },
        headline: mix.headline,
        summary: mix.summary,
        observations: mix.observations.map((item) => ({
          label: item.label,
          detail: item.detail,
          kind: item.kind,
        })),
        steps: 1,
        iterations: 1,
      };
    } catch (error) {
      const message = error instanceof Error ? error.message : "Unknown chemical.";
      return noReaction(chemicalA, chemicalB, message, amountA, amountB);
    }
  },
};

/**
 * Find two known chemicals in a prompt. The caller uses the reaction model for
 * a known pair, even when the table says that they do not react. The
 * limiting-reagent fallback is only for a pair that is not in the table.
 */
export function reactionForPrompt(prompt: string): {a: Chemical; b: Chemical} | null {
  const cleaned = prompt
    .replace(/^(what happens (if|when)|if|when|i|we)\s+/i, "")
    .replace(/\b(mix|mixes|mixing|react|reacts|reaction|combine|combined|together|two|solutions?|chemicals?)\b/gi, " ")
    .replace(/\s+/g, " ")
    .trim();
  const parts = cleaned
    .split(/\s+(?:with|and|plus|\+)\s+/i)
    .map((part) => part.trim())
    .filter(Boolean);
  for (let index = 0; index < parts.length - 1; index += 1) {
    const a = findChemicalPart(parts[index]);
    const b = findChemicalPart(parts[index + 1]);
    if (a && b && a.id !== b.id) return {a, b};
  }

  const found: Chemical[] = [];
  for (const chemical of CHEMICALS) {
    const keys = [chemical.name, chemical.formula, ...chemical.aliases];
    if (keys.some((key) => new RegExp(`\\b${escapeRegExp(key)}\\b`, "i").test(prompt))) {
      if (!found.some((item) => item.id === chemical.id)) found.push(chemical);
    }
  }
  if (found.length >= 2) return {a: found[0], b: found[1]};
  return null;
}
