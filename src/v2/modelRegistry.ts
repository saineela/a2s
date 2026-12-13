import type {
  ExecutionLimits,
  InputDefinition,
  KernelOutput,
  ModelFamily,
  OutputDefinition,
  Provenance,
  VisualizationSpec,
} from "./types";

export type RunContext = {
  limits: ExecutionLimits;
  seed?: number;
  cancelled: () => boolean;
  checkpoint: (steps?: number) => void;
};

export type ModelDefinition = {
  id: string;
  subject: string;
  subcategory: string;
  family: ModelFamily;
  title: string;
  description: string;
  equation: string;
  solver: string;
  inputs: InputDefinition[];
  outputs: OutputDefinition[];
  visualization: VisualizationSpec;
  assumptions: string[];
  limitations: string[];
  provenance: Provenance[];
  run: (inputs: Record<string, number | string | boolean>, context: RunContext) => KernelOutput;
};

const MODELS = new Map<string, ModelDefinition>();

export function registerModel(model: ModelDefinition): void {
  if (MODELS.has(model.id)) throw new Error(`Duplicate model id: ${model.id}`);
  MODELS.set(model.id, model);
}

export function registerModels(models: ModelDefinition[]): void {
  for (const model of models) registerModel(model);
}

export function getModel(id: string): ModelDefinition | undefined {
  return MODELS.get(id);
}

export function allModels(): ModelDefinition[] {
  return [...MODELS.values()];
}

export function modelExists(id: string): boolean {
  return MODELS.has(id);
}

export function clearModels(): void {
  MODELS.clear();
}

export function modelSummary(): Array<{
  id: string;
  subject: string;
  subcategory: string;
  family: ModelFamily;
  title: string;
  equation: string;
  solver: string;
  inputs: number;
  outputs: number;
}> {
  return allModels().map((model) => ({
    id: model.id,
    subject: model.subject,
    subcategory: model.subcategory,
    family: model.family,
    title: model.title,
    equation: model.equation,
    solver: model.solver,
    inputs: model.inputs.length,
    outputs: model.outputs.length,
  }));
}
