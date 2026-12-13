import type {SceneNode, SimulationSeries, Subject} from "../protocol/types";

/**
 * A2S protocol 2.0.
 *
 * A simulation is a declarative document. It names one registered model and one
 * registered solver. It contains data only: no JavaScript, no shell commands and
 * no network calls. The runtime validates the document, executes a trusted
 * kernel and returns computed values, a chart and a scene.
 */
export const A2S_V2_VERSION = "2.0" as const;

export type Difficulty = "intro" | "core" | "advanced";

export type InputKind = "number" | "integer" | "boolean" | "string" | "enum";

export type InputDefinition = {
  key: string;
  label: string;
  kind: InputKind;
  defaultValue: number | string | boolean;
  description?: string;
  unit?: string;
  min?: number;
  max?: number;
  step?: number;
  options?: readonly string[];
  required?: boolean;
  dependsOn?: string[];
};

export type OutputDefinition = {
  key: string;
  label: string;
  unit?: string;
  digits?: number;
  description?: string;
};

export type Provenance = {
  source: string;
  url?: string;
  note?: string;
  retrieved?: string;
};

export type VisualizationKind = "line" | "scatter" | "bar" | "value" | "diagram";

/** The picture a concept model chooses for its live stage. */
export type ConceptVisual =
  | "layers"
  | "machine"
  | "flow"
  | "cycle"
  | "balance"
  | "orbit"
  | "wave"
  | "circuit"
  | "cell"
  | "bars"
  | "rocket"
  | "curve"
  | "generic";

export type VisualizationSpec = {
  kind: VisualizationKind;
  title: string;
  /** Named picture for a concept model, such as "layers" or "machine". */
  motif?: ConceptVisual;
  xLabel?: string;
  yLabel?: string;
  xUnit?: string;
  yUnit?: string;
  /** Symbol plotted on the x axis for a line or scatter chart. */
  xVariable?: string;
  /** Expression plotted on the y axis, or the output key for a bar chart. */
  yExpression?: string;
  from?: number;
  to?: number;
  points?: number;
};

export type ExecutionLimits = {
  maxSteps: number;
  maxDurationMs: number;
  maxOutputPoints: number;
  maxTrials: number;
};

export type ModelFamily =
  | "analytical"
  | "numerical"
  | "ode"
  | "stochastic"
  | "algorithm"
  | "domain";

export type ModelReference = {
  id: string;
  family: ModelFamily;
  title: string;
  description: string;
  equation?: string;
  provenance: Provenance[];
};

export type SolverReference = {
  id: string;
  family: string;
  method: string;
};

export type SimulationSpecV2 = {
  version: typeof A2S_V2_VERSION;
  id: string;
  subject: Subject;
  subcategory: string;
  title: string;
  description: string;
  question: string;
  learningObjectives: string[];
  concepts: string[];
  model: ModelReference;
  solver: SolverReference;
  inputs: Record<string, number | string | boolean>;
  inputDefinitions: InputDefinition[];
  parameters: Record<string, number | string | boolean>;
  initialConditions: Record<string, number>;
  independentVariables: string[];
  dependentVariables: string[];
  stateVariables: string[];
  constants: Record<string, number>;
  units: Record<string, string>;
  constraints: string[];
  equations: string[];
  boundaryConditions: string[];
  execution: ExecutionLimits & {seed?: number};
  outputs: OutputDefinition[];
  observations: Array<{label: string; detail: string; kind?: string}>;
  visualization: VisualizationSpec;
  validation: {schema: string; checks: string[]};
  assumptions: string[];
  limitations: string[];
  provenance: Provenance[];
  difficulty: Difficulty;
  tags: string[];
  related: string[];
  /** Set when this example is a calibrated case of another library example. */
  variantOf?: string;
};

export type ValidationIssue = {
  code: string;
  path: string;
  message: string;
  fix?: string;
  severity: "error" | "warning";
};

export type ValidationReport = {
  valid: boolean;
  errors: ValidationIssue[];
  warnings: ValidationIssue[];
  checkedAt: string;
  checks: string[];
};

export type ExecutionMeta = {
  simulationId: string;
  modelId: string;
  solverId: string;
  status: "ok" | "failed" | "cancelled";
  durationMs: number;
  steps: number;
  iterations: number;
  seeded: boolean;
  seed?: number;
  validation: "passed" | "failed";
  warnings: string[];
  limits: ExecutionLimits;
};

export type KernelOutput = {
  values: Record<string, number | string | boolean>;
  series?: SimulationSeries;
  scene?: SceneNode[];
  headline?: string;
  summary?: string;
  observations?: Array<{label: string; detail: string; kind?: string}>;
  steps?: number;
  iterations?: number;
  warnings?: string[];
  trace?: Array<Record<string, unknown>>;
};

export type SimulationResultV2 = {
  version: typeof A2S_V2_VERSION;
  simulationId: string;
  subject: Subject;
  subcategory: string;
  modelId: string;
  solverId: string;
  headline: string;
  summary: string;
  values: Record<string, number | string | boolean>;
  outputs: Array<{key: string; label: string; value: number | string | boolean; unit?: string}>;
  observations: Array<{label: string; detail: string; kind?: string}>;
  equation: string;
  series?: SimulationSeries;
  scene: SceneNode[];
  explanation: string;
  assumptions: string[];
  limitations: string[];
  visualization: VisualizationSpec;
  provenance: Provenance[];
  difficulty: Difficulty;
  tags: string[];
  trace?: Array<Record<string, unknown>>;
  meta: ExecutionMeta;
};

export type A2S2ErrorCode =
  | "INVALID_SPEC"
  | "UNKNOWN_MODEL"
  | "UNKNOWN_SOLVER"
  | "UNSUPPORTED_MODEL"
  | "INPUT_INVALID"
  | "UNIT_INVALID"
  | "CONSTRAINT_FAILED"
  | "OUTPUT_INVALID"
  | "LIMIT_EXCEEDED"
  | "CANCELLED"
  | "UNKNOWN_SIMULATION"
  | "NO_MODEL_MATCH";

export class A2S2Error extends Error {
  readonly code: A2S2ErrorCode;
  readonly issues: ValidationIssue[];
  readonly status: number;

  constructor(code: A2S2ErrorCode, message: string, issues: ValidationIssue[] = [], status = 400) {
    super(message);
    this.name = "A2S2Error";
    this.code = code;
    this.issues = issues;
    this.status = status;
  }
}

export type ScenarioCell = number | string | boolean;

/** A compact definition used to build a full specification. */
export type ScenarioSeed = {
  id: string;
  title: string;
  question: string;
  equation: string;
  inputs: Array<[string, ScenarioCell, string?, string?, number?, number?]>;
  outputs: Array<[string, string, string?, string?, number?]>;
  viz?: {
    kind: VisualizationKind;
    xVariable?: string;
    yExpression?: string;
    from?: number;
    to?: number;
    points?: number;
    title?: string;
    xLabel?: string;
    yLabel?: string;
    xUnit?: string;
    yUnit?: string;
  };
  level?: Difficulty;
  tags?: string[];
  assumptions?: string[];
  limitations?: string[];
  provenance?: Provenance[];
  related?: string[];
  modelId?: string;
  solverId?: string;
  execution?: Partial<ExecutionLimits> & {seed?: number};
};
