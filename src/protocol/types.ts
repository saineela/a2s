/**
 * A2S protocol v1.0.
 *
 * An A2S document describes a simulation as data: one engine, its parameters,
 * its entities, an optional goal, and the knowledge it draws on. The runtime
 * owns the physics. Agents never send code.
 */

export const A2S_VERSION = "1.0" as const;

export const SUBJECTS = [
  "physics",
  "chemistry",
  "biology",
  "mathematics",
  "earth-space",
  "computing",
] as const;

export type Subject = (typeof SUBJECTS)[number];

export type ParamValue = number | string | boolean;

export type ParamKind = "number" | "integer" | "boolean" | "string" | "enum";

export type ParamSpec = {
  key: string;
  label: string;
  kind: ParamKind;
  defaultValue: ParamValue;
  description: string;
  min?: number;
  max?: number;
  step?: number;
  unit?: string;
  options?: readonly string[];
};

export type EntityFieldSpec = ParamSpec;

export type EntitySpec = {
  kind: string;
  label: string;
  description: string;
  min: number;
  max: number;
  fields: EntityFieldSpec[];
  required?: readonly string[];
};

export type SimulationEntity = {
  id: string;
  kind: string;
  [key: string]: ParamValue | undefined;
};

export type SimulationGoal = {
  kind: "predict" | "reach" | "explain";
  prompt: string;
  answer?: string;
  target?: number;
};

export type SimulationSpec = {
  version: typeof A2S_VERSION;
  id: string;
  engine: string;
  subject: Subject;
  title: string;
  question?: string;
  params: Record<string, ParamValue>;
  entities: SimulationEntity[];
  goal?: SimulationGoal;
  knowledge: string[];
  seed?: number;
};

export type ObservationKind =
  | "fizz"
  | "precipitate"
  | "color"
  | "heat"
  | "light"
  | "motion"
  | "value"
  | "none";

export type Observation = {
  kind: ObservationKind;
  label: string;
  detail: string;
};

export type SceneNode =
  | {
      type: "rect";
      x: number;
      y: number;
      w: number;
      h: number;
      fill?: string;
      stroke?: string;
      width?: number;
      rx?: number;
    }
  | {
      type: "circle";
      cx: number;
      cy: number;
      r: number;
      fill?: string;
      stroke?: string;
      width?: number;
    }
  | {
      type: "ellipse";
      cx: number;
      cy: number;
      rx: number;
      ry: number;
      fill?: string;
      stroke?: string;
      width?: number;
    }
  | {
      type: "line";
      x1: number;
      y1: number;
      x2: number;
      y2: number;
      stroke?: string;
      width?: number;
      dash?: boolean;
    }
  | {
      type: "path";
      d: string;
      fill?: string;
      stroke?: string;
      width?: number;
      dash?: boolean;
    }
  | {
      type: "polyline";
      points: Array<{x: number; y: number}>;
      fill?: string;
      stroke?: string;
      width?: number;
      dash?: boolean;
    }
  | {
      type: "polygon";
      points: Array<{x: number; y: number}>;
      fill?: string;
      stroke?: string;
      width?: number;
      dash?: boolean;
    }
  | {
      type: "arc";
      cx: number;
      cy: number;
      r: number;
      startAngle: number;
      endAngle: number;
      fill?: string;
      stroke?: string;
      width?: number;
      dash?: boolean;
    }
  | {
      type: "group";
      id?: string;
      transform?: string;
      opacity?: number;
      children: SceneNode[];
    }
  | {
      type: "text";
      x: number;
      y: number;
      text: string;
      size?: number;
      fill?: string;
      anchor?: "start" | "middle" | "end";
      weight?: number;
    };

export type SimulationSeries = {
  xLabel: string;
  yLabel: string;
  points: Array<{x: number; y: number}>;
};

export type SimulationResult = {
  simulationId: string;
  engine: string;
  headline: string;
  summary: string;
  values: Record<string, number | string | boolean>;
  observations: Observation[];
  series?: SimulationSeries;
  scene: SceneNode[];
  equation?: string;
  safety: string[];
  explanation: string;
  misconceptions: string[];
  knowledge: string[];
  goal?: {
    prompt: string;
    answer?: string;
    met?: boolean;
  };
};

export type EngineDefinition = {
  id: string;
  subject: Subject;
  title: string;
  tagline: string;
  description: string;
  tags: string[];
  teaches: string[];
  completion: string;
  params: ParamSpec[];
  entities?: EntitySpec;
  outputs: string[];
  knowledge: string[];
  run: (spec: SimulationSpec) => SimulationResult;
};

export type A2SErrorCode =
  | "UNKNOWN_ENGINE"
  | "INVALID_SPEC"
  | "NO_SIMULATION"
  | "PARSE_ERROR"
  | "UNKNOWN_CHEMICAL";

export class A2SError extends Error {
  readonly code: A2SErrorCode;
  readonly issues: string[];

  constructor(code: A2SErrorCode, message: string, issues: string[] = []) {
    super(message);
    this.name = "A2SError";
    this.code = code;
    this.issues = issues;
  }
}

export type A2SAnswer = {
  spec: SimulationSpec;
  result: SimulationResult;
  issues: string[];
};
