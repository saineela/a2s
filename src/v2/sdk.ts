import type {ScenarioSummary} from "./corpus";
import type {
  ExecutionLimits,
  ScenarioCell,
  SimulationResultV2,
  SimulationSpecV2,
  VisualizationSpec,
} from "./types";

/**
 * Small typed client for the A2S 2.0 HTTP API.
 *
 * The API is read-only except for the optional input overrides on POST. The
 * client never sends model code: a scenario id and scalar inputs are enough.
 */
export type A2S2CorpusResponse = {
  protocol: "A2S";
  version: "2.0";
  total: number;
  subjects: Record<string, {packs: number; rows: number; accepted: number; rejected: number}>;
  packs: number;
  models: number;
  audit: {ok: boolean; errors: string[]; warnings: string[]};
  scenarios: ScenarioSummary[];
};

export type A2S2ScenarioResponse = {
  protocol: "A2S";
  version: "2.0";
  spec: SimulationSpecV2;
  result: SimulationResultV2;
};

export type A2S2ModelSummary = {
  id: string;
  subject: string;
  subcategory: string;
  family: string;
  title: string;
  equation: string;
  solver: string;
  inputs: number;
  outputs: number;
};

export type A2S2ComposeOptions = {
  inputs?: Record<string, ScenarioCell>;
  title?: string;
  question?: string;
  visualization?: VisualizationSpec;
  execution?: Partial<ExecutionLimits> & {seed?: number};
};

export type A2S2StudioOptions = {
  subject?: string;
  inputs?: Record<string, ScenarioCell>;
};

export type A2S2StudioResponse = A2S2ScenarioResponse & {
  kind: "exact" | "new";
  prompt: string;
  matchedBy: "title" | "tag" | "question" | "closest";
  baseModelId: string;
  baseScenarioId: string;
  baseTitle: string;
  matches: Array<{scenario: ScenarioSummary; score: number; matched: string[]}>;
  parsedInputs: Array<{
    key: string;
    label: string;
    value: number | string | boolean;
    unit?: string;
  }>;
};

export type A2S2AuditResponse = {
  protocol: "A2S";
  version: "2.0";
  audit: {
    ok: boolean;
    total: number;
    errors: string[];
    warnings: string[];
    duplicates: Array<{key: string; ids: string[]}>;
    checks: Record<string, boolean>;
  };
};

export class A2S2Client {
  private readonly baseUrl: string;

  constructor(baseUrl = "") {
    this.baseUrl = baseUrl.replace(/\/+$/, "");
  }

  private async request<T>(path: string, init?: RequestInit): Promise<T> {
    const response = await fetch(`${this.baseUrl}${path}`, {
      ...init,
      headers: {accept: "application/json", ...(init?.body ? {"content-type": "application/json"} : {}), ...init?.headers},
      cache: "no-store",
    });
    const body = (await response.json()) as T & {error?: string; issues?: unknown};
    if (!response.ok) {
      const message = body.error ?? `A2S request failed with status ${response.status}.`;
      throw new Error(message);
    }
    return body;
  }

  /** List every scenario summary in the 2,800 example library. */
  listScenarios(): Promise<A2S2CorpusResponse> {
    return this.request<A2S2CorpusResponse>("/api/a2s/v2/scenarios");
  }

  /** Get one scenario with its specification and computed result. */
  getScenario(id: string): Promise<A2S2ScenarioResponse> {
    return this.request<A2S2ScenarioResponse>(`/api/a2s/v2/scenarios/${encodeURIComponent(id)}`);
  }

  /** Run one scenario, optionally with input overrides. */
  async run(id: string, inputs: Record<string, ScenarioCell> = {}): Promise<SimulationResultV2> {
    const body = await this.request<A2S2ScenarioResponse>(`/api/a2s/v2/scenarios/${encodeURIComponent(id)}`, {
      method: "POST",
      body: JSON.stringify({inputs}),
    });
    return body.result;
  }

  /** List every registered model that dynamic composition can use. */
  listModels(): Promise<{protocol: "A2S"; version: "2.0"; count: number; models: A2S2ModelSummary[]}> {
    return this.request("/api/a2s/v2/models");
  }

  /** Build and run a new spec from a registered model and scalar inputs. */
  compose(modelId: string, options: A2S2ComposeOptions = {}): Promise<A2S2ScenarioResponse> {
    return this.request<A2S2ScenarioResponse>("/api/a2s/v2/compose", {
      method: "POST",
      body: JSON.stringify({modelId, ...options}),
    });
  }

  /** Build the studio answer for a prompt. Exact topics open the library;
   * other prompts compose a new spec from the closest trusted model. */
  studio(prompt: string, options: A2S2StudioOptions = {}): Promise<A2S2StudioResponse> {
    return this.request<A2S2StudioResponse>("/api/a2s/v2/studio", {
      method: "POST",
      body: JSON.stringify({prompt, ...options}),
    });
  }

  /** Read the corpus audit. The full audit executes all 2,800 scenarios. */
  audit(): Promise<A2S2AuditResponse> {
    return this.request<A2S2AuditResponse>("/api/a2s/v2/audit");
  }
}

export function createA2S2Client(baseUrl = ""): A2S2Client {
  return new A2S2Client(baseUrl);
}
