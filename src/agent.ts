import {A2SError, type SimulationSpec, type Subject} from "./protocol/types";
import {ENGINES, catalogSummary, normaliseSpec} from "./catalog";
import {CHEMICALS, REACTIONS} from "./chemistry";
import {KNOWLEDGE_PACKS, knowledgeSummary} from "./knowledge";

/**
 * Prompt and response helpers for an LLM agent that composes A2S specs.
 * The model returns data. The A2S runtime validates it before anything runs.
 */

export type PromptOptions = {
  question: string;
  subject?: Subject;
  engine?: string;
  includeChemistry?: boolean;
};

export function buildSimulationPrompt(options: PromptOptions): string {
  const {question, subject, engine} = options;
  const lines: string[] = [
    "You are the A2S composer for WSim Canvas.",
    "A2S means Agent to Simulation. You turn a question into one simulation spec.",
    "Return JSON only. Do not write JavaScript, HTML or any other code.",
    "Use only the engines and parameters in this catalog. Do not invent an engine.",
    "",
    "## Engines",
    catalogSummary(),
  ];

  if (subject) {
    const pack = KNOWLEDGE_PACKS.find((item) => item.subject === subject);
    if (pack) {
      lines.push("", `## Knowledge pack: ${pack.title}`, pack.description);
      for (const topic of pack.topics) {
        lines.push(
          `- ${topic.id}: ${topic.title}. ${topic.summary} Concepts: ${topic.concepts
            .map((concept) => concept.term)
            .join(", ")}.`,
        );
      }
    }
  } else {
    lines.push("", "## Knowledge packs", knowledgeSummary());
  }

  if (options.includeChemistry !== false && (!subject || subject === "chemistry")) {
    lines.push(
      "",
      "## Known chemicals",
      CHEMICALS.map((chemical) => `${chemical.name} (${chemical.formula})`).join("; "),
      "",
      "## Known reactions",
      REACTIONS.map((reaction) => `${reaction.id}: ${reaction.equation}`).join("\n"),
    );
  }

  lines.push(
    "",
    "## Output schema",
    `{
  "engine": "one engine id from the catalog",
  "subject": "physics | chemistry | biology | mathematics | earth-space | computing",
  "title": "short title",
  "question": ${JSON.stringify(question)},
  "params": {"paramKey": "number, string or boolean"},
  "goal": {"kind": "predict", "prompt": "optional question", "answer": "optional expected answer", "target": 0},
  "knowledge": ["topic ids from the selected pack"]
}`,
    "",
    "## Rules",
    "- Pick exactly one engine.",
    "- Use SI units in params: m, m/s, kg, s, V, Ω, Hz, mol, L, K.",
    "- For a chemical mixture, use engine 'reaction' and put the chemical names or formulas in chemicalA and chemicalB.",
    "- Use amounts in moles and total volume in litres for a pH estimate.",
    "- Keep amounts at or below 0.1 mol in a school simulation.",
    "- Include only knowledge ids that exist in the selected pack.",
    "- If the question cannot be modelled, choose the closest engine and explain the limit in the title. Do not invent data.",
    "- Never include a key, a URL or instructions to run code.",
    "- If the user gave a subject, use it. Otherwise infer the subject from the question.",
    "",
    engine ? `The caller suggested the engine "${engine}". Use it unless it cannot model the question.` : "",
    `Question: ${question}`,
  );

  return lines.filter((line) => line !== undefined).join("\n");
}

export function extractJsonObject(text: string): string {
  const trimmed = text.trim();
  const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidate = fenced ? fenced[1].trim() : trimmed;
  const start = candidate.indexOf("{");
  if (start === -1) {
    throw new A2SError("PARSE_ERROR", "The response has no JSON object.");
  }

  let depth = 0;
  let inString = false;
  let escaped = false;
  for (let index = start; index < candidate.length; index += 1) {
    const character = candidate[index];
    if (inString) {
      if (escaped) {
        escaped = false;
      } else if (character === "\\") {
        escaped = true;
      } else if (character === '"') {
        inString = false;
      }
      continue;
    }
    if (character === '"') {
      inString = true;
    } else if (character === "{") {
      depth += 1;
    } else if (character === "}") {
      depth -= 1;
      if (depth === 0) return candidate.slice(start, index + 1);
    }
  }

  throw new A2SError("PARSE_ERROR", "The JSON object is not closed.");
}

export function parseSimulationResponse(text: string): SimulationSpec {
  const json = extractJsonObject(text);
  let parsed: unknown;
  try {
    parsed = JSON.parse(json);
  } catch (error) {
    throw new A2SError("PARSE_ERROR", "The response is not valid JSON.", [
      error instanceof Error ? error.message : "Unknown JSON error.",
    ]);
  }
  if (!parsed || typeof parsed !== "object") {
    throw new A2SError("PARSE_ERROR", "The JSON must be an object.");
  }
  const candidate =
    "spec" in parsed && parsed.spec && typeof parsed.spec === "object"
      ? (parsed.spec as Record<string, unknown>)
      : (parsed as Record<string, unknown>);

  try {
    return normaliseSpec(candidate);
  } catch (error) {
    if (error instanceof A2SError) throw error;
    throw new A2SError("INVALID_SPEC", "The spec could not be normalised.", [
      error instanceof Error ? error.message : "Unknown error.",
    ]);
  }
}

export function buildRepairPrompt(previousResponse: string, issues: string[]): string {
  return [
    "The A2S spec was rejected. Fix only the listed problems.",
    "Return one JSON object and nothing else.",
    "",
    "Problems:",
    ...issues.map((issue) => `- ${issue}`),
    "",
    "Previous response:",
    previousResponse.slice(0, 4000),
    "",
    `Allowed engines: ${ENGINES.map((engine) => engine.id).join(", ")}.`,
  ].join("\n");
}
