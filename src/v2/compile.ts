import type {Subject} from "../protocol/types";
import {CONSTANTS, evaluateExpression, type ExpressionScope} from "./expression";
import {isKnownUnit} from "./units";
import type {ModelDefinition} from "./modelRegistry";
import {DEFAULT_LIMITS} from "./runtime";
import type {
  Difficulty,
  ExecutionLimits,
  InputDefinition,
  ModelFamily,
  OutputDefinition,
  Provenance,
  ScenarioCell,
  SimulationSpecV2,
  VisualizationSpec,
} from "./types";

/**
 * Compact library rows.
 *
 * [id, title, question, equation, inputs, outputs, visualization, level, tags]
 *
 * inputs:  "name=value;name=value"
 * outputs: "key|label|expression|unit|digits" separated by ";"
 * viz:     "line|x|expression|from|to|points|x label|y label"
 *          "bar", "value", "diagram", or ""
 */
export type LibraryRow = [
  string,
  string,
  string,
  string,
  string,
  string,
  string?,
  (Difficulty | 1 | 2 | 3)?,
  string?,
];

export type LibraryPack = {
  id: string;
  subject: Subject;
  title: string;
  description: string;
  concepts: string[];
  assumptions: string[];
  limitations: string[];
  provenance: Provenance[];
  rows: LibraryRow[];
};

export type CompiledScenario = {
  spec: SimulationSpecV2;
  model: ModelDefinition;
};

const LEVEL: Record<string, Difficulty> = {
  "1": "intro",
  "2": "core",
  "3": "advanced",
  intro: "intro",
  core: "core",
  advanced: "advanced",
};

export function titleCase(value: string): string {
  return value
    .replace(/([a-z])([A-Z])/g, "$1 $2")
    .replace(/[_-]+/g, " ")
    .replace(/\b\w/g, (letter) => letter.toUpperCase())
    .replace(/\bPh\b/g, "pH")
    .replace(/\bRms\b/g, "RMS")
    .replace(/\bPv\b/g, "PV")
    .replace(/\bId\b/g, "ID");
}

function parseValue(raw: string): ScenarioCell {
  const text = raw.trim();
  if (text === "true") return true;
  if (text === "false") return false;
  if ((text.startsWith("\"") && text.endsWith("\"")) || (text.startsWith("'") && text.endsWith("'"))) {
    return text.slice(1, -1);
  }
  const value = Number(text);
  return Number.isFinite(value) ? value : text;
}

export function parseInputs(text: string): Record<string, ScenarioCell> {
  const values: Record<string, ScenarioCell> = {};
  if (!text.trim()) return values;
  for (const part of text.split(";")) {
    const at = part.indexOf("=");
    if (at < 1) throw new Error(`Bad input "${part}". Use name=value.`);
    const key = part.slice(0, at).trim();
    values[key] = parseValue(part.slice(at + 1));
  }
  return values;
}

export function parseOutputs(text: string): OutputDefinition[] {
  if (!text.trim()) throw new Error("A row needs at least one output.");
  return text.split(";").map((part) => {
    const fields = part.split("|");
    const inline = fields[0].split("=");
    const hasInline = inline.length > 1;
    const key = (hasInline ? inline[0] : fields[0])?.trim();
    const expression = (hasInline ? inline.slice(1).join("=") : fields[2])?.trim();
    const label = fields[1]?.trim();
    const rest = hasInline ? fields.slice(2) : fields.slice(2, 4);
    let unit: string | undefined;
    let digits: number | undefined;
    if (rest.length === 1) {
      if (isKnownUnit(rest[0])) unit = rest[0];
      else if (/^\d+$/.test(rest[0])) digits = Number(rest[0]);
      else unit = rest[0];
    } else if (rest.length >= 2) {
      unit = rest[0] || undefined;
      digits = rest[1] ? Number(rest[1]) : undefined;
    }
    if (!key || !expression) throw new Error(`Bad output "${part}". Use key=expression|label|unit|digits.`);
    return {
      key,
      label: (label || titleCase(key)).trim(),
      unit,
      digits,
      description: expression,
    };
  });
}

export function parseViz(text: string | undefined, outputs: OutputDefinition[]): VisualizationSpec {
  if (!text || !text.trim()) return {kind: "value", title: outputs[0].label};
  // Accept both pipes and semicolons as field separators in compact rows.
  const parts = text.replace(/;/g, "|").split("|");
  const kind = parts[0]?.trim() as VisualizationSpec["kind"];
  if (!["line", "scatter", "bar", "value", "diagram"].includes(kind)) {
    throw new Error(`Unknown visualization "${text}".`);
  }
  if (kind === "line" || kind === "scatter") {
    const [, xVariable, yExpression, from, to, points, xLabel, yLabel, xUnit, yUnit, title] = parts;
    if (!xVariable || !yExpression) throw new Error(`A ${kind} chart needs an x variable and an expression.`);
    return {
      kind,
      xVariable: xVariable.trim(),
      yExpression: yExpression.trim(),
      from: Number(from),
      to: Number(to),
      points: Number(points) || 80,
      xLabel: xLabel || xVariable,
      yLabel: yLabel || "value",
      xUnit,
      yUnit,
      title: title || outputs[0].label,
    };
  }
  return {kind, title: parts[1] || outputs[0].label};
}

const UNIT_GUESS: Record<string, string> = {
  angle: "deg",
  theta: "deg",
  alpha: "deg",
  beta: "deg",
  wavelength: "m",
  lambda: "m",
  distance: "m",
  length: "m",
  height: "m",
  radius: "m",
  r0: "m",
  d: "m",
  x: "",
  y: "",
  speed: "m/s",
  v: "m/s",
  velocity: "m/s",
  gravity: "m/s2",
  acceleration: "m/s2",
  a: "",
  time: "s",
  t: "s",
  halfLife: "s",
  temperature: "K",
  temp: "K",
  mass: "kg",
  moles: "mol",
  molarMass: "g/mol",
  molar_mass: "g/mol",
  volume: "L",
  pressure: "Pa",
  energy: "J",
  power: "W",
  force: "N",
  frequency: "Hz",
  f: "Hz",
  charge: "C",
  current: "A",
  voltage: "V",
  resistance: "ohm",
  concentration: "M",
  rate: "1/s",
  planetMass: "",
  starMass: "",
  massEarth: "",
  molecularMass: "g/mol",
  empiricalMass: "g/mol",
  monomerMass: "g/mol",
  polymerMass: "g/mol",
  productMass: "g/mol",
  reactantMass: "g/mol",
  elementMass: "g",
  compoundMass: "g",
  massFlow: "kg/s",
  moleFraction: "",
  weight: "",
  weightSquare: "",
  n1: "",
  n2: "",
  Z: "",
};

// Inputs that cannot be negative. The list is deliberately explicit: a single
// letter such as m or T means different things in different subjects.
const NONNEGATIVE = new Set([
  "mass",
  "moles",
  "amount",
  "volume",
  "pressure",
  "energy",
  "power",
  "force",
  "distance",
  "length",
  "height",
  "radius",
  "depth",
  "time",
  "halfLife",
  "speed",
  "frequency",
  "wavelength",
  "concentration",
  "count",
  "steps",
  "nodes",
  "items",
  "n",
  "t",
  "V",
  "P",
  "E",
  "F",
  "C",
  "k",
  "rate",
  "population",
  "individuals",
  "cells",
  "copies",
  "dose",
  "area",
  "width",
  "thickness",
  "age",
]);
const POSITIVE = new Set(["n1", "n2"]);

export function guessUnit(key: string, subject?: Subject): string {
  // Earth and space rows use several mass scales (solar, Earth, Moon, kg).
  // The chart label carries the scale, so a generic kg label would be wrong.
  if (subject === "earth-space" && key === "mass") return "";
  if (key in UNIT_GUESS) return UNIT_GUESS[key];
  const lower = key.toLowerCase();
  if (/(temp|kelvin)/.test(lower)) return "K";
  if (/(mass|weight)/.test(lower)) return "kg";
  if (/(time|duration|half|period)/.test(lower)) return "s";
  if (/(length|dist|radius|height|depth|width)/.test(lower)) return "m";
  if (/(volume|vol)/.test(lower)) return "L";
  if (/(mole|amount)/.test(lower)) return "mol";
  if (/(conc|molar)/.test(lower) && subject === "chemistry") return "M";
  if (/(energy|enthalpy|work)/.test(lower)) return "J";
  if (/(force|weight)/.test(lower)) return "N";
  if (/(power)/.test(lower)) return "W";
  if (/(press)/.test(lower)) return "Pa";
  if (/(freq)/.test(lower)) return "Hz";
  if (/(angle|phase)/.test(lower)) return "deg";
  return "";
}

function inputDefinitions(
  values: Record<string, ScenarioCell>,
  row: LibraryRow,
  pack: LibraryPack,
): InputDefinition[] {
  return Object.entries(values).map(([key, value]) => {
    const kind = typeof value === "number" ? "number" : typeof value === "boolean" ? "boolean" : "string";
    return {
      key,
      label: titleCase(key),
      kind,
      defaultValue: value,
      unit: typeof value === "number" ? guessUnit(key, pack.subject) : undefined,
      min: typeof value === "number" ? (POSITIVE.has(key) ? 1 : NONNEGATIVE.has(key) ? 0 : undefined) : undefined,
      description: `${titleCase(key)} used by the ${row[1]} model.`,
      required: true,
    };
  });
}

function seriesFor(
  viz: VisualizationSpec,
  scope: ExpressionScope,
  limits: ExecutionLimits,
): {series: {xLabel: string; yLabel: string; points: Array<{x: number; y: number}>} | undefined; points: number} {
  if ((viz.kind !== "line" && viz.kind !== "scatter") || !viz.xVariable || !viz.yExpression) {
    return {series: undefined, points: 0};
  }
  const from = viz.from ?? 0;
  const to = viz.to ?? 1;
  const count = Math.max(2, Math.min(limits.maxOutputPoints, Math.floor(viz.points ?? 80)));
  const points: Array<{x: number; y: number}> = [];
  for (let index = 0; index < count; index += 1) {
    const x = from + ((to - from) * index) / (count - 1);
    const local = {...scope, [viz.xVariable]: x};
    let y: number;
    try {
      y = evaluateExpression(viz.yExpression, local);
    } catch {
      y = Number.NaN;
    }
    if (Number.isFinite(y)) points.push({x, y});
  }
  if (points.length === 0) return {series: undefined, points: 0};
  return {
    series: {xLabel: viz.xLabel ?? viz.xVariable, yLabel: viz.yLabel ?? "value", points},
    points: points.length,
  };
}

function formatValue(value: number, digits?: number): string {
  if (!Number.isFinite(value)) return "—";
  const precision = digits ?? 3;
  const magnitude = Math.abs(value);
  if (magnitude !== 0 && (magnitude < 10 ** -precision || magnitude >= 1e7)) {
    return value.toExponential(Math.min(6, precision));
  }
  return String(Number(value.toFixed(precision)));
}

function variableSymbols(...expressions: string[]): string[] {
  const found = new Set<string>();
  for (const expression of expressions) {
    const names = expression.match(/[A-Za-z_][A-Za-z0-9_]*/g) ?? [];
    for (const name of names) {
      if (!(name in CONSTANTS) && !/^(sqrt|exp|ln|log|log2|log10|sin|cos|tan|asin|acos|atan|atan2|abs|min|max|pow|floor|ceil|round|sign|hypot|clamp|rad|deg|sinh|cosh|tanh|if|step|trunc|expm1)$/.test(name)) {
        found.add(name);
      }
    }
  }
  return [...found];
}

export function compilePack(pack: LibraryPack): CompiledScenario[] {
  if (pack.rows.length !== 11) {
    throw new Error(
      `${pack.subject}/${pack.id} must have 11 hand-written base rows, got ${pack.rows.length}.`,
    );
  }
  return pack.rows.map((row) => {
    const [localId, title, question, equation, inputText, outputText] = row;
    let vizText = row[6];
    let level = row[7];
    let tagText = row[8];
    if (typeof vizText !== "string") {
      tagText = typeof level === "string" ? level : tagText;
      level = vizText as (Difficulty | 1 | 2 | 3 | undefined);
      vizText = undefined;
    }
    const values = parseInputs(inputText);
    const outputs = parseOutputs(outputText);
    const visualization = parseViz(
      vizText || `value|${outputs[0].label}`,
      outputs,
    );
    const inputDefs = inputDefinitions(values, row, pack);
    const difficulty = LEVEL[String(level ?? 1)] ?? "intro";
    const tags = (tagText ?? pack.id).split("|").map((tag) => tag.trim()).filter(Boolean);
    const modelId = `${pack.subject}.${pack.id}.${localId}`;
    const solver = "analytical-expression";
    const family: ModelFamily = "analytical";

    const model: ModelDefinition = {
      id: modelId,
      subject: pack.subject,
      subcategory: pack.id,
      family,
      title,
      description: question,
      equation,
      solver,
      inputs: inputDefs,
      outputs,
      visualization,
      assumptions: pack.assumptions,
      limitations: pack.limitations,
      provenance: pack.provenance,
      run: (inputs, context) => {
        const scope: ExpressionScope = {};
        for (const [key, value] of Object.entries(inputs)) {
          if (typeof value === "number" || typeof value === "boolean") scope[key] = value;
        }
        const computed: Record<string, number | string | boolean> = {};
        let steps = 0;
        for (const definition of outputs) {
          context.checkpoint(1);
          const expression = definition.description ?? "0";
          let value: number;
          try {
            value = evaluateExpression(expression, scope);
          } catch (error) {
            throw new Error(
              `Output "${definition.key}" failed: ${error instanceof Error ? error.message : String(error)}.`,
            );
          }
          computed[definition.key] = value;
          scope[definition.key] = value;
          steps += 1;
        }
        const chart = seriesFor(visualization, scope, context.limits);
        let series = chart.series;
        if (!series && visualization.kind === "bar") {
          const numeric = outputs
            .map((definition, index) => ({x: index + 1, y: Number(computed[definition.key])}))
            .filter((point) => Number.isFinite(point.y));
          if (numeric.length > 0) {
            series = {xLabel: "output", yLabel: "value", points: numeric};
          }
        }
        const first = outputs[0];
        const firstValue = computed[first.key];
        const unitText = first.unit && first.unit !== "1" ? ` ${first.unit}` : "";
        const headline = `${first.label}: ${typeof firstValue === "number" ? formatValue(firstValue, first.digits) : String(firstValue)}${unitText}`;
        return {
          values: computed,
          series,
          headline,
          summary: `${title} evaluates ${equation}. ${first.label} is ${typeof firstValue === "number" ? formatValue(firstValue, first.digits) : String(firstValue)}${unitText}.`,
          observations: [
            {label: first.label, detail: `${first.label} = ${typeof firstValue === "number" ? formatValue(firstValue, first.digits) : String(firstValue)}${unitText}.`, kind: "value"},
            {label: "Model", detail: `${equation} The result comes from this declared equation, not from a stored answer.`, kind: "value"},
          ],
          steps: steps + chart.points,
          iterations: steps,
        };
      },
    };

    const symbols = variableSymbols(equation, ...outputs.map((output) => output.description ?? ""));
    const constants: Record<string, number> = {};
    for (const [name, value] of Object.entries(CONSTANTS)) {
      if (symbols.includes(name)) constants[name] = value;
    }
    const units: Record<string, string> = {};
    for (const definition of inputDefs) if (definition.unit) units[definition.key] = definition.unit;
    for (const definition of outputs) if (definition.unit) units[definition.key] = definition.unit;

    const spec: SimulationSpecV2 = {
      version: "2.0",
      id: modelId,
      subject: pack.subject,
      subcategory: pack.id,
      title,
      description: `${question} Model: ${equation}`,
      question,
      learningObjectives: [
        `Explain ${title.toLowerCase()} in your own words.`,
        `Use ${equation} to compute ${outputs[0].label.toLowerCase()}.`,
        `Read the result with its unit, assumptions and limitations.`,
      ],
      concepts: [...new Set([title, ...pack.concepts])].slice(0, 6),
      model: {
        id: modelId,
        family,
        title,
        description: question,
        equation,
        provenance: pack.provenance,
      },
      solver: {id: solver, family: "analytical", method: "Direct evaluation of a declared equation"},
      inputs: {...values},
      inputDefinitions: inputDefs,
      parameters: {...values},
      initialConditions: {},
      independentVariables: visualization.xVariable ? [visualization.xVariable] : [],
      dependentVariables: outputs.map((output) => output.key),
      stateVariables: [],
      constants,
      units,
      constraints: [],
      equations: [equation, ...outputs.map((output) => `${output.key} = ${output.description}`)],
      boundaryConditions: [],
      execution: {
        ...DEFAULT_LIMITS,
        maxOutputPoints: Math.max(80, Math.min(DEFAULT_LIMITS.maxOutputPoints, visualization.points ?? 80)),
      },
      outputs,
      observations: [
        {label: "Governing equation", detail: equation, kind: "value"},
        {label: "Assumptions", detail: pack.assumptions[0] ?? "The model uses the stated equation.", kind: "value"},
      ],
      visualization,
      validation: {
        schema: "a2s/v2",
        checks: ["schema", "input-types", "input-ranges", "units", "outputs-finite", "visualization"],
      },
      assumptions: [
        ...pack.assumptions,
        `Inputs are used as given in the units shown. The equation is evaluated in a dimensionless numeric scope.`,
      ],
      limitations: pack.limitations,
      provenance: pack.provenance,
      difficulty,
      tags,
      related: [],
    };
    return {spec, model};
  });
}

/** Build a specification around any registered model, including algorithm and ODE models. */
export function specFromModel(
  model: ModelDefinition,
  options: {
    id?: string;
    title?: string;
    description?: string;
    question?: string;
    learningObjectives?: string[];
    concepts?: string[];
    assumptions?: string[];
    limitations?: string[];
    provenance?: Provenance[];
    difficulty?: Difficulty;
    tags?: string[];
    inputs?: Record<string, ScenarioCell>;
    visualization?: VisualizationSpec;
    execution?: Partial<ExecutionLimits> & {seed?: number};
    related?: string[];
  } = {},
): SimulationSpecV2 {
  const values: Record<string, ScenarioCell> = {};
  for (const definition of model.inputs) {
    values[definition.key] = options.inputs?.[definition.key] ?? definition.defaultValue;
  }
  for (const key of Object.keys(options.inputs ?? {})) {
    if (!model.inputs.some((definition) => definition.key === key)) {
      throw new Error(`Unknown input "${key}" for model "${model.id}".`);
    }
  }
  const visualization = options.visualization ?? model.visualization;
  const units: Record<string, string> = {};
  for (const definition of model.inputs) if (definition.unit) units[definition.key] = definition.unit;
  for (const definition of model.outputs) if (definition.unit) units[definition.key] = definition.unit;
  const constants: Record<string, number> = {};
  for (const [name, value] of Object.entries(CONSTANTS)) {
    if (new RegExp(`\\b${name}\\b`).test(model.equation)) constants[name] = value;
  }
  const title = options.title ?? model.title;
  const question = options.question ?? model.description;
  return {
    version: "2.0",
    id: options.id ?? model.id,
    subject: model.subject as Subject,
    subcategory: model.subcategory,
    title,
    description: options.description ?? `${question} Model: ${model.equation}`,
    question,
    learningObjectives:
      options.learningObjectives ?? [
        `Explain ${title.toLowerCase()}.`,
        `Use ${model.equation} to compute ${model.outputs[0]?.label ?? "the result"}.`,
        "Read the execution metadata and the stated limitations.",
      ],
    concepts: options.concepts ?? [title, model.subcategory],
    model: {
      id: model.id,
      family: model.family,
      title: model.title,
      description: model.description,
      equation: model.equation,
      provenance: options.provenance ?? model.provenance,
    },
    solver: {id: model.solver, family: model.family, method: model.family},
    inputs: values,
    inputDefinitions: model.inputs,
    parameters: values,
    initialConditions: {},
    independentVariables: visualization.xVariable ? [visualization.xVariable] : [],
    dependentVariables: model.outputs.map((output) => output.key),
    stateVariables: [],
    constants,
    units,
    constraints: [],
    equations: [model.equation],
    boundaryConditions: [],
    execution: {
      ...DEFAULT_LIMITS,
      maxOutputPoints: Math.max(80, Math.min(DEFAULT_LIMITS.maxOutputPoints, visualization.points ?? 120)),
      ...options.execution,
    },
    outputs: model.outputs,
    observations: [
      {label: "Model", detail: model.equation, kind: "value"},
      {label: "Method", detail: model.description, kind: "value"},
    ],
    visualization,
    validation: {schema: "a2s/v2", checks: ["schema", "inputs", "units", "outputs-finite", "limits"]},
    assumptions: options.assumptions ?? model.assumptions,
    limitations: options.limitations ?? model.limitations,
    provenance: options.provenance ?? model.provenance,
    difficulty: options.difficulty ?? "core",
    tags: options.tags ?? [model.subcategory],
    related: options.related ?? [],
  };
}
