import {SUBJECTS, type Subject} from "../protocol/types";
import {CONSTANTS, checkExpression, evaluateExpression} from "./expression";
import {getModel, type RunContext} from "./modelRegistry";
import {buildVisualization} from "./scene";
import {getSolver, SOLVERS} from "./solvers";
import {
  A2S2Error,
  A2S_V2_VERSION,
  type ExecutionLimits,
  type SimulationResultV2,
  type SimulationSpecV2,
  type ValidationIssue,
  type ValidationReport,
} from "./types";
import {isKnownUnit} from "./units";

export const DEFAULT_LIMITS: ExecutionLimits = {
  maxSteps: 20000,
  maxDurationMs: 5000,
  maxOutputPoints: 600,
  maxTrials: 200000,
};

export const HARD_LIMITS: ExecutionLimits = {
  maxSteps: 500000,
  maxDurationMs: 30000,
  maxOutputPoints: 5000,
  maxTrials: 1000000,
};

const SLUG = /^[a-z0-9][a-z0-9._/-]*$/;

function issue(
  code: string,
  path: string,
  message: string,
  fix?: string,
  severity: "error" | "warning" = "error",
): ValidationIssue {
  return {code, path, message, fix, severity};
}

function isScalar(value: unknown): value is number | string | boolean {
  return typeof value === "number" || typeof value === "string" || typeof value === "boolean";
}

function finite(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value);
}

export function coerceInput(
  definition: SimulationSpecV2["inputDefinitions"][number],
  raw: unknown,
): number | string | boolean | undefined {
  if (definition.kind === "number" || definition.kind === "integer") {
    const value = typeof raw === "string" && raw.trim() !== "" ? Number(raw) : raw;
    if (!finite(value)) return undefined;
    if (definition.kind === "integer" && !Number.isInteger(value)) return undefined;
    return value;
  }
  if (definition.kind === "boolean") {
    if (typeof raw === "boolean") return raw;
    if (raw === "true") return true;
    if (raw === "false") return false;
    return undefined;
  }
  if (definition.kind === "enum") {
    return typeof raw === "string" && definition.options?.includes(raw) ? raw : undefined;
  }
  if (typeof raw === "string") return raw;
  if (typeof raw === "number" && Number.isFinite(raw)) return String(raw);
  return undefined;
}

export function validateSpec(spec: SimulationSpecV2): ValidationReport {
  const errors: ValidationIssue[] = [];
  const warnings: ValidationIssue[] = [];
  const checks: string[] = [];
  const add = (
    code: string,
    path: string,
    message: string,
    fix?: string,
    severity: "error" | "warning" = "error",
  ) => {
    const item = issue(code, path, message, fix, severity);
    if (severity === "error") errors.push(item);
    else warnings.push(item);
  };

  checks.push("schema");
  if (!spec || typeof spec !== "object" || Array.isArray(spec)) {
    add("SCHEMA", "$", "The specification must be an object.");
    return {valid: false, errors, warnings, checkedAt: new Date().toISOString(), checks};
  }
  if (spec.version !== A2S_V2_VERSION) {
    add("SCHEMA", "version", `The specification version must be "${A2S_V2_VERSION}".`);
  }
  if (typeof spec.id !== "string" || !SLUG.test(spec.id) || spec.id.length > 120) {
    add("SCHEMA", "id", "The id must be a lower-case slug of at most 120 characters.", "Use letters, numbers, dots, dashes and slashes.");
  }
  checks.push("subject");
  if (!SUBJECTS.includes(spec.subject as Subject)) {
    add("SCHEMA", "subject", `Unknown subject "${String(spec.subject)}".`, `Use one of: ${SUBJECTS.join(", ")}.`);
  }
  if (typeof spec.subcategory !== "string" || spec.subcategory.trim() === "") {
    add("SCHEMA", "subcategory", "A subcategory is required.");
  }
  if (typeof spec.title !== "string" || spec.title.trim() === "") {
    add("SCHEMA", "title", "A title is required.");
  }
  if (typeof spec.question !== "string" || spec.question.trim() === "") {
    add("SCHEMA", "question", "A question is required.");
  }
  if (!Array.isArray(spec.learningObjectives) || spec.learningObjectives.length === 0) {
    add("SCHEMA", "learningObjectives", "At least one learning objective is required.");
  }
  if (!Array.isArray(spec.concepts) || spec.concepts.length === 0) {
    add("SCHEMA", "concepts", "At least one concept is required.");
  }
  checks.push("model-reference");
  if (!spec.model || typeof spec.model.id !== "string") {
    add("SCHEMA", "model", "A model reference is required.");
  } else {
    const model = getModel(spec.model.id);
    if (!model) {
      add("UNKNOWN_MODEL", "model.id", `Unknown model "${spec.model.id}".`, "List models with GET /api/a2s/v2/models.");
    } else if (model.family !== spec.model.family) {
      add("SCHEMA", "model.family", `Model family "${spec.model.family}" does not match the registry ("${model.family}").`);
    }
  }
  checks.push("solver-reference");
  if (!spec.solver || typeof spec.solver.id !== "string") {
    add("SCHEMA", "solver", "A solver reference is required.");
  } else {
    const solver = getSolver(spec.solver.id);
    if (!solver) {
      add("UNKNOWN_SOLVER", "solver.id", `Unknown solver "${spec.solver.id}".`, `Use one of: ${SOLVERS.map((item) => item.id).join(", ")}.`);
    } else if (spec.model && typeof spec.model.id === "string") {
      const model = getModel(spec.model.id);
      if (model && !solver.supports.includes(model.family) && !solver.supports.includes(model.id)) {
        add(
          "UNSUPPORTED_MODEL",
          "solver.id",
          `Solver "${solver.id}" does not declare support for model family "${model.family}".`,
          `Use a solver whose supports list includes "${model.family}".`,
        );
      }
    }
  }
  checks.push("inputs");
  if (!Array.isArray(spec.inputDefinitions)) {
    add("SCHEMA", "inputDefinitions", "Input definitions must be an array.");
  } else {
    const keys = new Set<string>();
    for (const [index, definition] of spec.inputDefinitions.entries()) {
      const path = `inputDefinitions[${index}]`;
      if (!definition || typeof definition.key !== "string" || !/^[A-Za-z_][A-Za-z0-9_]*$/.test(definition.key)) {
        add("SCHEMA", `${path}.key`, "Each input key must be a valid identifier.");
        continue;
      }
      if (keys.has(definition.key)) add("SCHEMA", `${path}.key`, `Duplicate input "${definition.key}".`);
      keys.add(definition.key);
      if (typeof definition.label !== "string" || definition.label.trim() === "") {
        add("SCHEMA", `${path}.label`, "Each input needs a label.");
      }
      if (!["number", "integer", "boolean", "string", "enum"].includes(definition.kind)) {
        add("SCHEMA", `${path}.kind`, `Unknown input kind "${String(definition.kind)}".`);
      }
      if (definition.unit && !isKnownUnit(definition.unit)) {
        add("UNIT_INVALID", `${path}.unit`, `Unknown unit "${definition.unit}".`, "Use a unit from the A2S unit registry.");
      }
      if (definition.kind === "number" || definition.kind === "integer") {
        if (!finite(definition.defaultValue)) add("SCHEMA", `${path}.defaultValue`, "A numeric input needs a finite default.");
        if (definition.min !== undefined && !finite(definition.min)) add("SCHEMA", `${path}.min`, "The minimum must be a finite number.");
        if (definition.max !== undefined && !finite(definition.max)) add("SCHEMA", `${path}.max`, "The maximum must be a finite number.");
        if (finite(definition.min) && finite(definition.max) && definition.min > definition.max) {
          add("SCHEMA", `${path}.max`, "The maximum must be greater than the minimum.");
        }
      }
    }
    if (!spec.inputs || typeof spec.inputs !== "object" || Array.isArray(spec.inputs)) {
      add("SCHEMA", "inputs", "The inputs field must be an object.");
    } else {
      for (const definition of spec.inputDefinitions) {
        const value = spec.inputs[definition.key];
        if (value === undefined) {
          add("INPUT_INVALID", `inputs.${definition.key}`, `Missing input "${definition.key}".`, `Provide a value or use the default ${String(definition.defaultValue)}.`);
          continue;
        }
        const coerced = coerceInput(definition, value);
        if (coerced === undefined) {
          add("INPUT_INVALID", `inputs.${definition.key}`, `"${definition.key}" is not a valid ${definition.kind}.`);
          continue;
        }
        if ((definition.kind === "number" || definition.kind === "integer") && typeof coerced === "number") {
          if (definition.min !== undefined && coerced < definition.min) {
            add("INPUT_INVALID", `inputs.${definition.key}`, `"${definition.key}" must be at least ${definition.min}.`);
          }
          if (definition.max !== undefined && coerced > definition.max) {
            add("INPUT_INVALID", `inputs.${definition.key}`, `"${definition.key}" must be at most ${definition.max}.`);
          }
        }
      }
      for (const key of Object.keys(spec.inputs)) {
        if (!keys.has(key)) {
          add("INPUT_INVALID", `inputs.${key}`, `Unknown input "${key}".`, `Allowed inputs: ${[...keys].join(", ")}.`);
        }
      }
    }
  }
  checks.push("units");
  if (!spec.units || typeof spec.units !== "object") {
    add("SCHEMA", "units", "A units map is required.");
  } else {
    for (const [key, unit] of Object.entries(spec.units)) {
      if (unit !== "" && !isKnownUnit(unit)) {
        add("UNIT_INVALID", `units.${key}`, `Unknown unit "${unit}".`);
      }
    }
  }
  checks.push("outputs");
  if (!Array.isArray(spec.outputs) || spec.outputs.length === 0) {
    add("SCHEMA", "outputs", "At least one output is required.");
  } else {
    const keys = new Set<string>();
    for (const [index, output] of spec.outputs.entries()) {
      if (!output || typeof output.key !== "string" || output.key.trim() === "") {
        add("SCHEMA", `outputs[${index}].key`, "Each output needs a key.");
        continue;
      }
      if (keys.has(output.key)) add("SCHEMA", `outputs[${index}].key`, `Duplicate output "${output.key}".`);
      keys.add(output.key);
      if (typeof output.label !== "string" || output.label.trim() === "") {
        add("SCHEMA", `outputs[${index}].label`, "Each output needs a label.");
      }
      if (output.unit && !isKnownUnit(output.unit)) {
        add("UNIT_INVALID", `outputs[${index}].unit`, `Unknown unit "${output.unit}".`);
      }
    }
  }
  checks.push("visualization");
  if (!spec.visualization || !["line", "scatter", "bar", "value", "diagram"].includes(spec.visualization.kind)) {
    add("SCHEMA", "visualization.kind", "A visualization kind is required.");
  } else {
    if (typeof spec.visualization.title !== "string" || spec.visualization.title.trim() === "") {
      add("SCHEMA", "visualization.title", "A visualization title is required.");
    }
    if (spec.visualization.kind === "line" || spec.visualization.kind === "scatter") {
      if (!spec.visualization.xVariable || !spec.visualization.yExpression) {
        add("SCHEMA", "visualization", "A line or scatter chart needs an x variable and a y expression.");
      }
      if (spec.visualization.yExpression && !checkExpression(spec.visualization.yExpression).ok) {
        add("SCHEMA", "visualization.yExpression", `The chart expression is invalid: ${checkExpression(spec.visualization.yExpression).error}`);
      }
      if (finite(spec.visualization.from) && finite(spec.visualization.to) && spec.visualization.from >= spec.visualization.to) {
        add("SCHEMA", "visualization", "The chart range must start below it ends.");
      }
    }
  }
  checks.push("constraints");
  if (!Array.isArray(spec.constraints)) {
    add("SCHEMA", "constraints", "Constraints must be an array of expressions.");
  } else if (spec.inputs && typeof spec.inputs === "object") {
    const scope: Record<string, number> = {};
    for (const [key, value] of Object.entries(spec.inputs)) {
      if (finite(value)) scope[key] = value;
    }
    for (const [index, constraint] of spec.constraints.entries()) {
      const parsed = checkExpression(constraint);
      if (!parsed.ok) {
        add("CONSTRAINT_FAILED", `constraints[${index}]`, `Invalid constraint: ${parsed.error}`, "Use a numeric expression that must be greater than zero.");
        continue;
      }
      try {
        const value = evaluateExpression(constraint, scope);
        if (value <= 0) {
          add("CONSTRAINT_FAILED", `constraints[${index}]`, `Constraint "${constraint}" is not satisfied (value ${value}).`, "Change an input so the constraint is positive.");
        }
      } catch (error) {
        add("CONSTRAINT_FAILED", `constraints[${index}]`, `Could not evaluate constraint: ${error instanceof Error ? error.message : String(error)}.`);
      }
    }
  }
  checks.push("execution-limits");
  if (!spec.execution || typeof spec.execution !== "object") {
    add("SCHEMA", "execution", "Execution limits are required.");
  } else {
    const limits: Array<[keyof ExecutionLimits, number]> = [
      ["maxSteps", 1],
      ["maxDurationMs", 1],
      ["maxOutputPoints", 1],
      ["maxTrials", 1],
    ];
    for (const [key, minimum] of limits) {
      const value = spec.execution[key];
      if (!finite(value) || value < minimum) {
        add("LIMIT_EXCEEDED", `execution.${key}`, `"${key}" must be a number of at least ${minimum}.`);
      } else if (value > HARD_LIMITS[key]) {
        add("LIMIT_EXCEEDED", `execution.${key}`, `"${key}" exceeds the hard limit of ${HARD_LIMITS[key]}.`, `Set it to ${HARD_LIMITS[key]} or less.`);
      }
    }
    const solver = spec.solver ? getSolver(spec.solver.id) : undefined;
    if (solver && !solver.deterministic && spec.execution.seed === undefined) {
      add("INPUT_INVALID", "execution.seed", "A stochastic solver needs an integer seed.", "Set execution.seed to make the run reproducible.");
    }
  }
  checks.push("scientific-metadata");
  if (!Array.isArray(spec.assumptions) || spec.assumptions.length === 0) {
    add("SCHEMA", "assumptions", "At least one model assumption is required.", undefined, "warning");
  }
  if (!Array.isArray(spec.limitations) || spec.limitations.length === 0) {
    add("SCHEMA", "limitations", "At least one known limitation is required.", undefined, "warning");
  }
  if (!Array.isArray(spec.provenance) || spec.provenance.length === 0) {
    add("SCHEMA", "provenance", "At least one source is required.", undefined, "warning");
  }
  if (!["intro", "core", "advanced"].includes(spec.difficulty)) {
    add("SCHEMA", "difficulty", "Difficulty must be intro, core or advanced.");
  }
  if (!Array.isArray(spec.tags) || spec.tags.length === 0) {
    add("SCHEMA", "tags", "At least one tag is required.", undefined, "warning");
  }

  return {
    valid: errors.length === 0,
    errors,
    warnings,
    checkedAt: new Date().toISOString(),
    checks,
  };
}

function usedConstants(spec: SimulationSpecV2): Record<string, number> {
  const text = [
    spec.model.equation ?? "",
    ...spec.outputs.map((output) => output.description ?? ""),
    ...spec.equations,
    spec.visualization.yExpression ?? "",
  ].join(" ");
  const found: Record<string, number> = {};
  for (const [name, value] of Object.entries(CONSTANTS)) {
    if (new RegExp(`\\b${name}\\b`).test(text)) found[name] = value;
  }
  return found;
}

export function executeSpec(spec: SimulationSpecV2, options: {cancel?: () => boolean} = {}): SimulationResultV2 {
  const report = validateSpec(spec);
  if (!report.valid) {
    throw new A2S2Error("INVALID_SPEC", "The simulation specification is not valid.", report.errors);
  }
  const model = getModel(spec.model.id);
  if (!model) throw new A2S2Error("UNKNOWN_MODEL", `Unknown model "${spec.model.id}".`, [], 404);
  const solver = getSolver(spec.solver.id);
  if (!solver) throw new A2S2Error("UNKNOWN_SOLVER", `Unknown solver "${spec.solver.id}".`, [], 404);

  const limits: ExecutionLimits = {
    maxSteps: Math.min(spec.execution.maxSteps, HARD_LIMITS.maxSteps),
    maxDurationMs: Math.min(spec.execution.maxDurationMs, HARD_LIMITS.maxDurationMs),
    maxOutputPoints: Math.min(spec.execution.maxOutputPoints, HARD_LIMITS.maxOutputPoints),
    maxTrials: Math.min(spec.execution.maxTrials, HARD_LIMITS.maxTrials),
  };
  const started = Date.now();
  let steps = 0;
  let cancelled = false;
  const context: RunContext = {
    limits,
    seed: spec.execution.seed,
    cancelled: () => {
      if (options.cancel?.()) {
        cancelled = true;
        return true;
      }
      return Date.now() - started > limits.maxDurationMs;
    },
    checkpoint: (count = 1) => {
      steps += count;
      if (steps > limits.maxSteps) {
        throw new A2S2Error("LIMIT_EXCEEDED", `The run exceeded the ${limits.maxSteps} step limit.`);
      }
      if (Date.now() - started > limits.maxDurationMs) {
        throw new A2S2Error("LIMIT_EXCEEDED", `The run exceeded the ${limits.maxDurationMs} ms time limit.`);
      }
      if (context.cancelled()) throw new A2S2Error("CANCELLED", "The run was cancelled.", [], 499);
    },
  };

  // Normalise inputs through the declared definitions so the model sees numbers.
  const inputs: Record<string, number | string | boolean> = {};
  for (const definition of spec.inputDefinitions) {
    const coerced = coerceInput(definition, spec.inputs[definition.key]);
    if (coerced === undefined) {
      throw new A2S2Error("INPUT_INVALID", `Input "${definition.key}" is not valid.`, [
        issue("INPUT_INVALID", `inputs.${definition.key}`, `Expected a ${definition.kind}.`),
      ]);
    }
    inputs[definition.key] = coerced;
  }

  let output;
  try {
    output = model.run(inputs, context);
  } catch (error) {
    if (error instanceof A2S2Error) throw error;
    const message = error instanceof Error ? error.message : String(error);
    throw new A2S2Error("OUTPUT_INVALID", `The model could not compute a result: ${message}`);
  }
  if (cancelled) throw new A2S2Error("CANCELLED", "The run was cancelled.", [], 499);

  for (const [key, value] of Object.entries(output.values)) {
    if (typeof value === "number" && !Number.isFinite(value)) {
      throw new A2S2Error("OUTPUT_INVALID", `Output "${key}" is not a finite number.`, [
        issue("OUTPUT_INVALID", `values.${key}`, "The model produced NaN or Infinity.", "Check the input domain, for example a negative square root or division by zero."),
      ]);
    }
    if (!isScalar(value)) {
      throw new A2S2Error("OUTPUT_INVALID", `Output "${key}" has an unsupported type.`);
    }
  }
  for (const definition of spec.outputs) {
    if (output.values[definition.key] === undefined) {
      throw new A2S2Error("OUTPUT_INVALID", `The model did not return "${definition.key}".`, [
        issue("OUTPUT_INVALID", `outputs.${definition.key}`, "A declared output is missing from the computed result."),
      ]);
    }
  }

  const warnings = [...report.warnings.map((item) => item.message), ...(output.warnings ?? [])];
  const durationMs = Date.now() - started;
  const scene =
    output.scene ??
    buildVisualization(
      spec.visualization,
      output.series,
      output.values,
      spec.outputs,
      spec.model.equation ?? spec.equations[0] ?? "",
    );

  const outputs = spec.outputs.map((definition) => ({
    key: definition.key,
    label: definition.label,
    value: output.values[definition.key],
    unit: definition.unit,
  }));

  return {
    version: A2S_V2_VERSION,
    simulationId: spec.id,
    subject: spec.subject,
    subcategory: spec.subcategory,
    modelId: model.id,
    solverId: solver.id,
    headline:
      output.headline ??
      `${spec.title}: ${String(outputs[0]?.value ?? "computed")}${
        outputs[0]?.unit && outputs[0].unit !== "1" ? ` ${outputs[0].unit}` : ""
      }`,
    summary: output.summary ?? `${spec.title} ran with ${solver.title}.`,
    values: output.values,
    outputs,
    observations: output.observations ?? spec.observations,
    equation: spec.model.equation ?? spec.equations[0] ?? "",
    series: output.series,
    scene,
    explanation:
      output.summary ??
      `${spec.model.description} This is a ${spec.difficulty} ${spec.subcategory} model. Read the assumptions and limitations before you use the result.`,
    assumptions: spec.assumptions,
    limitations: spec.limitations,
    visualization: spec.visualization,
    provenance: spec.provenance,
    difficulty: spec.difficulty,
    tags: spec.tags,
    trace: output.trace,
    meta: {
      simulationId: spec.id,
      modelId: model.id,
      solverId: solver.id,
      status: "ok",
      durationMs,
      steps: output.steps ?? steps,
      iterations: output.iterations ?? output.steps ?? steps,
      seeded: spec.execution.seed !== undefined,
      seed: spec.execution.seed,
      validation: "passed",
      warnings,
      limits,
    },
  };
}

export function specConstants(spec: SimulationSpecV2): Record<string, number> {
  return usedConstants(spec);
}

export function runSpec(input: SimulationSpecV2, options: {cancel?: () => boolean} = {}): SimulationResultV2 {
  return executeSpec(input, options);
}
