import type {Subject} from "../protocol/types";
import type {CompiledScenario} from "./compile";
import type {InputDefinition, ScenarioCell, SimulationSpecV2} from "./types";

/**
 * A2S 2.0 corpus expansion.
 *
 * The hand-written library has 726 base examples. This layer adds calibrated
 * cases to each base example: the model, equation, solver and outputs stay the
 * same, but one input takes a different value from the model's own domain. The
 * result is a new, validated example with its own id, title, question and
 * controls. Nothing here invents an equation or a stored answer.
 */

export const HANDWRITTEN_EXAMPLES = 726;
export const CORPUS_TARGET = 2800;

export const SUBJECT_TARGETS: Record<Subject, number> = {
  physics: 467,
  chemistry: 467,
  biology: 467,
  mathematics: 467,
  "earth-space": 466,
  computing: 466,
};

export const PACK_TARGETS = {min: 42, max: 43} as const;

const FRACTIONS = [0.12, 0.28, 0.44, 0.6, 0.76, 0.9];
const POSITIVE_FACTORS = [0.5, 0.75, 1.5, 2, 3, 4];

const FRACTION_KEYS = new Set([
  "probability",
  "p",
  "fraction",
  "efficiency",
  "yield",
  "conversion",
  "alleleFrequency",
  "fitness",
  "share",
  "fractional",
]);

const INTEGER_KEYS = new Set([
  "n",
  "n1",
  "n2",
  "steps",
  "count",
  "counts",
  "nodes",
  "items",
  "trials",
  "population",
  "individuals",
  "cells",
  "copies",
  "generation",
  "generations",
  "size",
  "k",
  "m1",
  "m2",
  "m",
  "points",
  "samples",
  "trials",
  "rolls",
  "seeds",
  "levels",
  "layers",
  "units",
  "workers",
  "processes",
  "threads",
  "degree",
  "order",
  "prime",
]);

function clamp(value: number, min?: number, max?: number): number {
  let next = value;
  if (typeof min === "number") next = Math.max(min, next);
  if (typeof max === "number") next = Math.min(max, next);
  return next;
}

function isInteger(definition: InputDefinition): boolean {
  return (
    INTEGER_KEYS.has(definition.key) ||
    /(count|number|steps|trials|size|population|generation|index|level|layer|degree|order)$/i.test(
      definition.key,
    )
  );
}

function normalise(definition: InputDefinition, value: number): number {
  let next = value;
  if (definition.unit === "deg") next = clamp(next, 0, 89.5);
  if (definition.unit === "K") next = clamp(next, 1);
  if (FRACTION_KEYS.has(definition.key)) next = clamp(next, 0.01, 0.99);
  if (isInteger(definition)) next = Math.round(next);
  next = clamp(next, definition.min, definition.max);
  return next;
}

function keyOf(definition: InputDefinition, value: number): string {
  return `${definition.key}:${value.toPrecision(12)}`;
}

function formatValue(value: number): string {
  if (!Number.isFinite(value)) return "—";
  const magnitude = Math.abs(value);
  if (magnitude !== 0 && (magnitude < 1e-3 || magnitude >= 1e6)) {
    return value.toExponential(3);
  }
  return String(Number(value.toPrecision(4)));
}

function valueCandidates(definition: InputDefinition, spec: SimulationSpecV2): number[] {
  const viz = spec.visualization;
  const base = Number(definition.defaultValue);
  const values: number[] = [];
  const push = (value: number) => {
    if (!Number.isFinite(value)) return;
    const next = normalise(definition, value);
    if (!Number.isFinite(next)) return;
    if (Math.abs(next - base) <= Math.max(1e-9, Math.abs(base) * 1e-9)) return;
    if (values.some((item) => Math.abs(item - next) <= Math.max(1e-9, Math.abs(next) * 1e-9))) return;
    values.push(next);
  };

  const isChart = viz.kind === "line" || viz.kind === "scatter";
  const from = typeof viz.from === "number" ? viz.from : undefined;
  const to = typeof viz.to === "number" ? viz.to : undefined;

  if (isChart && definition.key === viz.xVariable && from !== undefined && to !== undefined && to > from) {
    for (const fraction of FRACTIONS) {
      push(from + (to - from) * fraction);
    }
    if (values.length >= 6) return values;
  }

  if (base > 0) {
    for (const factor of POSITIVE_FACTORS) {
      push(base * factor);
    }
  } else {
    const fallback =
      definition.unit === "deg"
        ? [15, 30, 45, 60, 75, 89]
        : definition.unit === "s"
          ? [0.5, 1, 2, 5, 10, 30]
          : definition.unit === "K"
            ? [273, 300, 350, 400, 500, 1000]
            : definition.unit === "mol" || definition.unit === "M" || definition.unit === "L"
              ? [0.1, 0.25, 0.5, 1, 2, 5]
              : [0.25, 0.5, 1, 2, 5, 10];
    for (const value of fallback) push(value);
  }

  return values;
}

function makeVariant(
  base: CompiledScenario,
  definition: InputDefinition,
  value: number,
  sequence: number,
): CompiledScenario {
  const spec = base.spec;
  const unit = definition.unit && definition.unit !== "1" ? ` ${definition.unit}` : "";
  const label = formatValue(value);
  const title = `${spec.title} — ${definition.label} ${label}${unit}`;
  const output = spec.outputs[0];
  const question = `${spec.title} — ${definition.label} ${label}${unit}. Compute the ${output.label.toLowerCase()}.`;
  const inputs: Record<string, ScenarioCell> = {...spec.inputs, [definition.key]: value};
  const inputDefinitions = spec.inputDefinitions.map((item) =>
    item.key === definition.key ? {...item, defaultValue: value} : item,
  );
  const provenance = [
    ...spec.provenance,
    {
      source: "A2S 2.0 calibrated variant",
      note: `Varies ${definition.label.toLowerCase()} to ${label}${unit} from the base example ${spec.id}. The model and equation are unchanged.`,
    },
  ];
  const variant: SimulationSpecV2 = {
    ...spec,
    id: `${spec.id}-v${sequence}`,
    title,
    question,
    description: `${question} Model: ${spec.model.equation ?? spec.equations[0] ?? ""}`,
    inputs,
    inputDefinitions,
    parameters: inputs,
    assumptions: [
      ...spec.assumptions,
      "This example varies one input while the model and equation stay fixed.",
    ],
    provenance,
    tags: [...new Set([...spec.tags, "variant", definition.key])],
    related: [spec.id],
    variantOf: spec.id,
  };
  return {spec: variant, model: base.model};
}

function candidatesFor(base: CompiledScenario, max: number): CompiledScenario[] {
  const numeric = base.spec.inputDefinitions.filter(
    (definition) =>
      typeof definition.defaultValue === "number" &&
      (definition.kind === "number" || definition.kind === "integer"),
  );
  if (numeric.length === 0) return [];
  const xKey = base.spec.visualization.xVariable;
  const xDefinition = numeric.find((definition) => definition.key === xKey);
  const isChart = base.spec.visualization.kind === "line" || base.spec.visualization.kind === "scatter";
  const drivers = isChart && xDefinition
    ? [xDefinition]
    : xDefinition
      ? [xDefinition, ...numeric.filter((definition) => definition !== xDefinition)]
      : numeric;
  const candidates: CompiledScenario[] = [];
  const seen = new Set<string>();
  let sequence = 0;

  for (const definition of drivers) {
    for (const value of valueCandidates(definition, base.spec)) {
      const key = keyOf(definition, value);
      if (seen.has(key)) continue;
      seen.add(key);
      sequence += 1;
      candidates.push(makeVariant(base, definition, value, sequence));
      if (candidates.length >= max) return candidates;
    }
  }
  return candidates;
}

/** Add 31 or 32 calibrated cases to one pack of eleven base examples. */
export function expandPack(bases: CompiledScenario[], target: number): CompiledScenario[] {
  const need = target - bases.length;
  if (need <= 0) return [];
  const candidates = bases.map((base) => candidatesFor(base, 6));
  const variants: CompiledScenario[] = [];
  for (let round = 0; variants.length < need; round += 1) {
    let added = false;
    for (let index = 0; index < bases.length && variants.length < need; index += 1) {
      const candidate = candidates[index][round];
      if (!candidate) continue;
      variants.push(candidate);
      added = true;
    }
    if (!added) break;
  }
  if (variants.length < need) {
    throw new Error(
      `A2S corpus expansion could not build ${need} variants for pack ${bases[0]?.spec.subcategory ?? "?"} (got ${variants.length}).`,
    );
  }
  return variants;
}

/** Expand a compiled base library to the fixed 2,800-example corpus. */
export function expandLibrary(baseCompiled: CompiledScenario[]): CompiledScenario[] {
  const bySubject = new Map<Subject, Map<string, CompiledScenario[]>>();
  for (const item of baseCompiled) {
    const packs = bySubject.get(item.spec.subject) ?? new Map<string, CompiledScenario[]>();
    const rows = packs.get(item.spec.subcategory) ?? [];
    rows.push(item);
    packs.set(item.spec.subcategory, rows);
    bySubject.set(item.spec.subject, packs);
  }

  const expanded: CompiledScenario[] = [];
  for (const [subject, packs] of bySubject) {
    const entries = [...packs.entries()];
    const total = SUBJECT_TARGETS[subject];
    const extra = total - entries.reduce((sum, [, rows]) => sum + rows.length, 0);
    if (extra < 0) {
      throw new Error(`A2S subject ${subject} already has more than its target of ${total} examples.`);
    }
    const perPack = Math.floor(extra / entries.length);
    const remainder = extra % entries.length;
    entries.forEach(([, rows], index) => {
      const target = rows.length + perPack + (index < remainder ? 1 : 0);
      expanded.push(...rows, ...expandPack(rows, target));
    });
  }

  if (expanded.length !== CORPUS_TARGET) {
    throw new Error(`A2S expansion produced ${expanded.length} examples; expected ${CORPUS_TARGET}.`);
  }
  return expanded;
}
