import type {Subject} from "../protocol/types";
import {SUBJECTS} from "../protocol/types";
import {compilePack, type CompiledScenario, type LibraryPack} from "./compile";
import {getLibraryPacks, setLibraryPacks} from "./dataset";
import {CORPUS_TARGET, SUBJECT_TARGETS, expandLibrary} from "./expansion";
import {OUTBREAK_MODEL} from "./epidemic";
import {PENDULUM_MOTION_MODEL} from "./pendulum";
import {MIX_CHEMICALS_MODEL} from "./reaction";
import {allModels, clearModels, getModel, modelSummary, registerModel, registerModels} from "./modelRegistry";
import {executeSpec, validateSpec} from "./runtime";
import {A2S2Error} from "./types";
import type {
  Difficulty,
  ScenarioCell,
  SimulationResultV2,
  SimulationSpecV2,
  ValidationReport,
  VisualizationSpec,
} from "./types";

/**
 * Replace the active library after a checked download.
 * The compiled scenarios and registered models rebuild on the next read.
 */
export function useLibraryPacks(packs: LibraryPack[]): void {
  setLibraryPacks(packs);
  BASE_COMPILED = undefined;
  COMPILED = undefined;
  REGISTERED = false;
  clearModels();
}

let BASE_COMPILED: CompiledScenario[] | undefined;
let COMPILED: CompiledScenario[] | undefined;
let REGISTERED = false;

export function ensureLibrary(): CompiledScenario[] {
  if (!BASE_COMPILED) {
    BASE_COMPILED = getLibraryPacks().flatMap((pack) => compilePack(pack));
  }
  if (!COMPILED) {
    COMPILED = expandLibrary(BASE_COMPILED);
  }
  if (!REGISTERED) {
    registerModels(BASE_COMPILED.map((item) => item.model));
    // One trusted model outside the 2,800-row corpus. The corpus keeps its
    // fixed counts; the studio can still plan a real outbreak with deaths.
    if (!getModel(OUTBREAK_MODEL.id)) registerModel(OUTBREAK_MODEL);
    // A trusted reaction model built on the checked chemistry table.
    if (!getModel(MIX_CHEMICALS_MODEL.id)) registerModel(MIX_CHEMICALS_MODEL);
    // A trusted pendulum motion model. The corpus keeps its fixed counts;
    // the studio can show how the swing works, not only its period.
    if (!getModel(PENDULUM_MOTION_MODEL.id)) registerModel(PENDULUM_MOTION_MODEL);
    REGISTERED = true;
  }
  return COMPILED;
}

export function allScenarios(): SimulationSpecV2[] {
  return ensureLibrary().map((item) => item.spec);
}

export function getScenario(id: string): SimulationSpecV2 | undefined {
  return ensureLibrary().find((item) => item.spec.id === id)?.spec;
}

export function runScenario(
  id: string,
  overrides: Record<string, ScenarioCell> = {},
): {spec: SimulationSpecV2; result: SimulationResultV2} | undefined {
    const scenario = ensureLibrary().find((item) => item.spec.id === id);
  if (!scenario) return undefined;
  const allowed = new Set(scenario.spec.inputDefinitions.map((definition) => definition.key));
  for (const key of Object.keys(overrides)) {
    if (!allowed.has(key)) {
      throw new A2S2Error("INPUT_INVALID", `Unknown input "${key}".`, [
        {
          code: "INPUT_INVALID",
          path: `inputs.${key}`,
          message: `Allowed inputs: ${[...allowed].join(", ")}.`,
          severity: "error",
        },
      ]);
    }
  }
  const spec = {...scenario.spec, inputs: {...scenario.spec.inputs, ...overrides}};
  return {spec, result: executeSpec(spec)};
}

export function scenariosForSubject(subject: Subject): SimulationSpecV2[] {
  return allScenarios().filter((spec) => spec.subject === subject);
}

export function scenariosForSubcategory(subject: Subject, subcategory: string): SimulationSpecV2[] {
  return allScenarios().filter((spec) => spec.subject === subject && spec.subcategory === subcategory);
}

export type ScenarioSummary = {
  id: string;
  title: string;
  question: string;
  subject: Subject;
  subcategory: string;
  modelId: string;
  solverId: string;
  difficulty: Difficulty;
  tags: string[];
  equation: string;
  visualization: VisualizationSpec["kind"];
  variantOf?: string;
};

export function scenarioSummary(): ScenarioSummary[] {
  return allScenarios().map((spec) => ({
    id: spec.id,
    title: spec.title,
    question: spec.question,
    subject: spec.subject,
    subcategory: spec.subcategory,
    modelId: spec.model.id,
    solverId: spec.solver.id,
    difficulty: spec.difficulty,
    tags: spec.tags,
    equation: spec.model.equation ?? spec.equations[0] ?? "",
    visualization: spec.visualization.kind,
    variantOf: spec.variantOf,
  }));
}

export type CorpusAudit = {
  ok: boolean;
  generatedAt: string;
  total: number;
  subjects: Record<string, {packs: number; rows: number; accepted: number; rejected: number}>;
  errors: string[];
  warnings: string[];
  duplicates: Array<{key: string; ids: string[]}>;
  checks: {
    countPerSubject: boolean;
    elevenPacksPerSubject: boolean;
    totalTarget: boolean;
    balancedPacks: boolean;
    uniqueIds: boolean;
    metadataComplete: boolean;
    modelsResolve: boolean;
    solversResolve: boolean;
    validationPassed: boolean;
    executionPassed: boolean;
    outputsFinite: boolean;
    visualizationPresent: boolean;
  };
  timings: {validationMs: number; executionMs: number};
  modelCount: number;
};

function signature(spec: SimulationSpecV2): string {
  const inputs = Object.entries(spec.inputs)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([key, value]) => `${key}=${String(value)}`)
    .join(",");
  const outputs = spec.outputs.map((output) => output.key).sort().join(",");
  return `${spec.model.equation}|${inputs}|${outputs}`;
}

function schemaSignature(spec: SimulationSpecV2): string {
  const inputs = Object.keys(spec.inputs).sort().join(",");
  const outputs = spec.outputs.map((output) => output.key).sort().join(",");
  return `${spec.model.equation}|${inputs}|${outputs}`;
}

export function auditCorpus(options: {execute?: boolean} = {}): CorpusAudit {
  const started = Date.now();
  const compiled = ensureLibrary();
  const errors: string[] = [];
  const warnings: string[] = [];
  const subjects: CorpusAudit["subjects"] = {};
  const duplicates = new Map<string, string[]>();
  const baseSchemas = new Map<string, string[]>();
  const equations = new Map<string, string[]>();
  const ids = new Set<string>();
  const titles = new Set<string>();
  let metadataComplete = true;
  let modelsResolve = true;
  let solversResolve = true;
  let validationPassed = true;
  let executionPassed = true;
  let outputsFinite = true;
  let visualizationPresent = true;
  let validationMs = 0;
  let executionMs = 0;

  for (const subject of SUBJECTS) {
    const packs = getLibraryPacks().filter((pack) => pack.subject === subject);
    const rows = compiled.filter((item) => item.spec.subject === subject).length;
    subjects[subject] = {packs: packs.length, rows, accepted: 0, rejected: 0};
  }

  for (const {spec, model} of compiled) {
    const subjectStats = subjects[spec.subject];
    const reject = (message: string) => {
      errors.push(message);
      if (subjectStats) subjectStats.rejected += 1;
    };
    if (ids.has(spec.id)) reject(`Duplicate scenario id: ${spec.id}.`);
    ids.add(spec.id);
    if (titles.has(spec.title)) warnings.push(`Duplicate title: ${spec.title}.`);
    titles.add(spec.title);
    if (
      !spec.title ||
      !spec.question ||
      !spec.description ||
      spec.learningObjectives.length === 0 ||
      spec.concepts.length === 0 ||
      spec.assumptions.length === 0 ||
      spec.limitations.length === 0 ||
      spec.provenance.length === 0 ||
      spec.tags.length === 0 ||
      spec.outputs.length === 0
    ) {
      metadataComplete = false;
      reject(`Incomplete metadata: ${spec.id}.`);
    }
    if (!getModel(spec.model.id)) {
      modelsResolve = false;
      reject(`Model does not resolve: ${spec.id}.`);
    }
    if (!model)solversResolve = false;
    const validationStarted = Date.now();
    const report: ValidationReport = validateSpec(spec);
    validationMs += Date.now() - validationStarted;
    if (!report.valid) {
      validationPassed = false;
      reject(`Validation failed for ${spec.id}: ${report.errors.map((error) => error.message).join(" ")}`);
    }
    if (!spec.visualization || !spec.visualization.kind) {
      visualizationPresent = false;
      reject(`No visualization for ${spec.id}.`);
    }
    if (options.execute !== false && report.valid) {
      const executionStarted = Date.now();
      try {
        const result = executeSpec(spec);
        executionMs += Date.now() - executionStarted;
        for (const output of spec.outputs) {
          const value = result.values[output.key];
          if (typeof value === "number" && !Number.isFinite(value)) {
            outputsFinite = false;
            reject(`Non-finite output ${output.key} in ${spec.id}.`);
          }
        }
        if (result.scene.length === 0) {
          visualizationPresent = false;
          reject(`Empty scene for ${spec.id}.`);
        }
        if (result.meta.modelId !== spec.model.id || result.meta.solverId !== spec.solver.id) {
          reject(`Execution metadata mismatch for ${spec.id}.`);
        }
        subjectStats!.accepted += 1;
      } catch (error) {
        executionPassed = false;
        reject(`Execution failed for ${spec.id}: ${error instanceof Error ? error.message : String(error)}.`);
      }
    } else if (report.valid) {
      subjectStats!.accepted += 1;
    }
    const key = signature(spec);
    const list = duplicates.get(key) ?? [];
    list.push(spec.id);
    duplicates.set(key, list);
    if (!spec.variantOf) {
      const schema = schemaSignature(spec);
      const schemaList = baseSchemas.get(schema) ?? [];
      schemaList.push(spec.id);
      baseSchemas.set(schema, schemaList);
      const equation = (spec.model.equation ?? "").replace(/\s+/g, " ").trim().toLowerCase();
      if (equation) {
        const equationList = equations.get(equation) ?? [];
        equationList.push(spec.id);
        equations.set(equation, equationList);
      }
    }
  }

  const duplicateGroups = [
    ...[...duplicates.entries()]
      .filter(([, list]) => list.length > 1)
      .map(([key, list]) => ({key: `signature:${key}`, ids: list})),
    ...[...baseSchemas.entries()]
      .filter(([, list]) => list.length > 1)
      .map(([key, list]) => ({key: `base-signature:${key}`, ids: list})),
    ...[...equations.entries()]
      .filter(([, list]) => list.length > 1)
      .map(([key, list]) => ({key: `equation:${key}`, ids: list})),
  ];
  if (duplicateGroups.length > 0) {
    for (const group of duplicateGroups) {
      warnings.push(`Duplicate ${group.key.startsWith("equation:") ? "equation" : "signature"}: ${group.ids.join(", ")}.`);
    }
  }

  const packSizes = new Map<string, number>();
  for (const {spec} of compiled) {
    const key = `${spec.subject}/${spec.subcategory}`;
    packSizes.set(key, (packSizes.get(key) ?? 0) + 1);
  }
  const countPerSubject = SUBJECTS.every(
    (subject) => subjects[subject]?.accepted === SUBJECT_TARGETS[subject],
  );
  const elevenPacksPerSubject = SUBJECTS.every((subject) => subjects[subject]?.packs === 11);
  const totalTarget = compiled.length === CORPUS_TARGET;
  const balancedPacks = [...packSizes.values()].every((size) => size === 42 || size === 43);
  const ok =
    countPerSubject &&
    elevenPacksPerSubject &&
    totalTarget &&
    balancedPacks &&
    ids.size === CORPUS_TARGET &&
    errors.length === 0 &&
    duplicateGroups.length === 0;

  return {
    ok,
    generatedAt: new Date().toISOString(),
    total: compiled.length,
    subjects,
    errors,
    warnings,
    duplicates: duplicateGroups,
    checks: {
      countPerSubject,
      elevenPacksPerSubject,
      totalTarget,
      balancedPacks,
      uniqueIds: ids.size === compiled.length,
      metadataComplete,
      modelsResolve,
      solversResolve,
      validationPassed,
      executionPassed,
      outputsFinite,
      visualizationPresent,
    },
    timings: {validationMs, executionMs},
    modelCount: allModels().length,
  };
}

export type CorpusStats = {
  total: number;
  subjects: Record<string, {total: number; packs: number}>;
  packs: number;
  models: number;
  solvers: number;
};

export function corpusStats(): CorpusStats {
  ensureLibrary();
  const specs = allScenarios();
  const bySubject = Object.fromEntries(
    SUBJECTS.map((subject) => {
      const list = specs.filter((spec) => spec.subject === subject);
      return [subject, {total: list.length, packs: new Set(list.map((spec) => spec.subcategory)).size}];
    }),
  );
  return {
    total: specs.length,
    subjects: bySubject,
    packs: new Set(specs.map((spec) => spec.subcategory)).size,
    models: modelSummary().length,
    solvers: new Set(specs.map((spec) => spec.solver.id)).size,
  };
}
