import {
  A2SError,
  type A2SAnswer,
  type ParamValue,
  type SimulationResult,
  type SimulationSpec,
  type Subject,
} from "./protocol/types";
import {getEngine, normaliseSpec} from "./catalog";
import {CHEMICALS, type Chemical} from "./chemistry";
import {detectSubject, getTopic, searchKnowledge} from "./knowledge";

export type AnswerOptions = {
  subject?: Subject;
  engine?: string;
  params?: Record<string, ParamValue>;
  knowledge?: string[];
  title?: string;
};

const ENGINE_PRIORITY = [
  "reaction",
  "solution",
  "gas",
  "circuit",
  "pendulum",
  "balance",
  "waves",
  "decay",
  "population",
  "function",
  "sorting",
  "projectile",
];

const ENGINE_KEYWORDS: Record<string, string[]> = {
  reaction: ["mix", "react", "reaction", "chemical", "neutralis", "precipitat", "indicator", "acid", "base", "vinegar", "baking soda"],
  solution: ["dilut", "concentration", "molarity", "molar", "dissolve", "solution"],
  gas: ["ideal gas", "gas law", "pv = nrt", "pressure", "gas", "moles of gas"],
  circuit: ["circuit", "resistor", "voltage", "current", "ohm", "battery", "series", "parallel"],
  pendulum: ["pendulum", "swing", "oscillat"],
  balance: ["balance", "torque", "lever", "seesaw", "pivot", "moment"],
  waves: ["wave", "frequency", "wavelength", "sound", "light", "echo", "amplitude"],
  decay: ["half-life", "half life", "half life", "decay", "radioactive", "carbon dat"],
  population: ["population", "bacteria", "growth", "carrying capacity", "ecosystem", "species"],
  function: ["quadratic", "parabola", "function", "graph", "roots", "vertex", "equation"],
  sorting: ["sort", "inversion", "algorithm", "array", "list"],
  projectile: ["projectile", "launch", "trajectory", "range", "throw", "kick", "cannon", "ball", "angle"],
};

const SUBJECT_FALLBACK: Record<Subject, string> = {
  physics: "projectile",
  chemistry: "reaction",
  biology: "population",
  mathematics: "function",
  "earth-space": "function",
  computing: "sorting",
};

export function findChemicalMentions(text: string): Chemical[] {
  const lower = text.toLowerCase();
  const matches: Array<{chemical: Chemical; index: number; length: number}> = [];

  for (const chemical of CHEMICALS) {
    const keys = new Set([chemical.name, chemical.formula, chemical.id, ...chemical.aliases]);
    for (const key of keys) {
      const needle = key.toLowerCase();
      if (needle.length < 2) continue;
      let index = lower.indexOf(needle);
      while (index !== -1) {
        const before = lower[index - 1] ?? " ";
        const after = lower[index + needle.length] ?? " ";
        if (!/[a-z0-9]/.test(before) && !/[a-z0-9]/.test(after)) {
          matches.push({chemical, index, length: needle.length});
        }
        index = lower.indexOf(needle, index + 1);
      }
    }
  }

  matches.sort((left, right) => left.index - right.index || right.length - left.length);
  const seen = new Set<string>();
  const picked: Chemical[] = [];
  let lastEnd = -1;
  for (const match of matches) {
    if (match.index < lastEnd) continue;
    if (seen.has(match.chemical.id)) continue;
    seen.add(match.chemical.id);
    picked.push(match.chemical);
    lastEnd = match.index + match.length;
  }
  return picked;
}

function numberMatches(text: string, pattern: RegExp): number[] {
  const values: number[] = [];
  const flags = pattern.flags.includes("g") ? pattern.flags : `${pattern.flags}g`;
  const regex = new RegExp(pattern.source, flags);
  for (const match of text.matchAll(regex)) {
    const value = Number(match[1]);
    if (Number.isFinite(value)) values.push(value);
  }
  return values;
}

function firstNumber(text: string, pattern: RegExp): number | undefined {
  return numberMatches(text, pattern)[0];
}

function angle(text: string): number | undefined {
  return firstNumber(text, /(\d+(?:\.\d+)?)\s*(?:°|degrees?)\b/i);
}

function speed(text: string): number | undefined {
  const ms = firstNumber(text, /(\d+(?:\.\d+)?)\s*(?:m\/s|metres? per second|meters? per second)\b/i);
  if (ms !== undefined) return ms;
  const kmh = firstNumber(text, /(\d+(?:\.\d+)?)\s*(?:km\/h|kilometres? per hour|kilometers? per hour)\b/i);
  return kmh !== undefined ? kmh / 3.6 : undefined;
}

function distances(text: string): number[] {
  return numberMatches(text, /(\d+(?:\.\d+)?)\s*(?:m|metres?|meters?)(?!\s*\/s)\b/gi);
}

function masses(text: string): number[] {
  return numberMatches(text, /(\d+(?:\.\d+)?)\s*(?:kg|kilograms?)\b/gi);
}

function moles(text: string): number[] {
  return numberMatches(text, /(\d+(?:\.\d+)?)\s*(?:mol|moles?)\b/gi);
}

function temperatures(text: string): number | undefined {
  const kelvin = firstNumber(text, /(\d+(?:\.\d+)?)\s*k\b/i);
  if (kelvin !== undefined) return kelvin;
  const celsius = firstNumber(text, /(\d+(?:\.\d+)?)\s*(?:°c|degrees? celsius)\b/i);
  return celsius !== undefined ? celsius + 273.15 : undefined;
}

function volumes(text: string): number[] {
  const found: number[] = [];
  const regex = /(\d+(?:\.\d+)?)\s*(ml|millilit(?:er|re)s?|l|lit(?:er|re)s?)\b/gi;
  for (const match of text.matchAll(regex)) {
    const value = Number(match[1]);
    if (!Number.isFinite(value)) continue;
    found.push(/^m/i.test(match[2]) ? value / 1000 : value);
  }
  return found;
}

function coefficient(raw: string | undefined, fallback = 1): number {
  if (raw === undefined) return fallback;
  const cleaned = raw.replace(/\s/g, "");
  if (cleaned === "" || cleaned === "+") return 1;
  if (cleaned === "-") return -1;
  const value = Number(cleaned);
  return Number.isFinite(value) ? value : fallback;
}

function quadraticParams(text: string): Record<string, ParamValue> {
  const params: Record<string, ParamValue> = {};
  const aMatch = text.match(/([+-]?\s*\d*\.?\d*)\s*x\s*(?:\^?2|²)/i);
  if (aMatch) params.a = coefficient(aMatch[1]);
  const bMatch = text.match(/([+-]?\s*\d*\.?\d*)\s*x(?!\s*(?:\^?2|²))/i);
  if (bMatch) params.b = coefficient(bMatch[1]);
  const cMatch = text.match(/([+-]\s*\d+(?:\.\d+)?)\s*$/);
  if (cMatch) params.c = coefficient(cMatch[1]);
  return params;
}

function extractParams(engine: string, text: string): Record<string, ParamValue> {
  const params: Record<string, ParamValue> = {};
  const set = (key: string, value: number | undefined) => {
    if (value !== undefined) params[key] = value;
  };

  if (engine === "projectile") {
    set("angle", angle(text));
    set("speed", speed(text));
    set("target", firstNumber(text, /target\s*(?:is|at|of)?\s*(\d+(?:\.\d+)?)\s*m\b/i));
    set("height", firstNumber(text, /(\d+(?:\.\d+)?)\s*m\s*(?:high|above|up)\b/i));
    set("gravity", firstNumber(text, /gravity\s*(?:of|=|is)?\s*(\d+(?:\.\d+)?)/i));
  } else if (engine === "pendulum") {
    set("length", distances(text)[0]);
    set("amplitude", angle(text));
    set("gravity", firstNumber(text, /gravity\s*(?:of|=|is)?\s*(\d+(?:\.\d+)?)/i));
  } else if (engine === "balance") {
    const weights = masses(text);
    if (weights[0] !== undefined) params.leftMass = weights[0];
    if (weights[1] !== undefined) params.rightMass = weights[1];
    const arms = distances(text);
    if (arms[0] !== undefined) params.leftDistance = arms[0];
    if (arms[1] !== undefined) params.rightDistance = arms[1];
  } else if (engine === "circuit") {
    set("voltage", firstNumber(text, /(\d+(?:\.\d+)?)\s*v\b/i));
    const resistance = numberMatches(text, /(\d+(?:\.\d+)?)\s*(?:Ω|ohms?)\b/gi);
    if (resistance[0] !== undefined) params.r1 = resistance[0];
    if (resistance[1] !== undefined) params.r2 = resistance[1];
    if (resistance[2] !== undefined) params.r3 = resistance[2];
    if (/parallel/i.test(text)) params.mode = "parallel";
    if (/series/i.test(text)) params.mode = "series";
  } else if (engine === "gas") {
    set("moles", moles(text)[0]);
    set("temperature", temperatures(text));
    set("volume", volumes(text)[0]);
  } else if (engine === "waves") {
    set("frequency", firstNumber(text, /(\d+(?:\.\d+)?)\s*(?:hz|hertz)\b/i));
    set("wavelength", firstNumber(text, /wavelength\s*(?:of|=|is)?\s*(\d+(?:\.\d+)?)\s*m\b/i) ?? distances(text)[0]);
    set("amplitude", firstNumber(text, /amplitude\s*(?:of|=|is)?\s*(\d+(?:\.\d+)?)\s*m\b/i));
  } else if (engine === "solution") {
    set("stockConcentration", firstNumber(text, /(\d+(?:\.\d+)?)\s*m\b/i));
    const allVolumes = volumes(text);
    if (allVolumes[0] !== undefined) params.stockVolume = allVolumes[0] * 1000;
    if (allVolumes[1] !== undefined) params.addedVolume = allVolumes[1] * 1000;
    const chemical = findChemicalMentions(text)[0];
    if (chemical) params.solute = chemical.name;
  } else if (engine === "population") {
    set("initial", firstNumber(text, /(\d+)\s*(?:bacteria|individuals|rabbits|fish|organisms|cells)\b/i));
    set("growthRate", firstNumber(text, /growth rate\s*(?:of|=|is)?\s*(\d+(?:\.\d+)?)/i));
    set("carryingCapacity", firstNumber(text, /carrying capacity\s*(?:of|=|is)?\s*(\d+)/i));
    set("time", firstNumber(text, /(?:after|for)\s*(\d+(?:\.\d+)?)\s*(?:hours?|days?|weeks?|years?|time units?)/i));
  } else if (engine === "function") {
    Object.assign(params, quadraticParams(text));
  } else if (engine === "sorting") {
    const bracket = text.match(/\[([^\]]+)]/);
    const afterSort = text.match(/(?:sort|order)\s*(?:this\s*list\s*)?[:\s]*([\d\s,.-]+)/i);
    const list = bracket?.[1] ?? afterSort?.[1];
    if (list) {
      const values = list
        .split(/[,\s]+/)
        .map((value) => Number(value))
        .filter((value) => Number.isFinite(value))
        .slice(0, 8);
      if (values.length >= 2) params.data = values.join(", ");
    }
  } else if (engine === "decay") {
    set("initial", firstNumber(text, /(\d+(?:\.\d+)?)\s*(?:g|grams?|mg|kg|units?)\b/i));
    set("halfLife", firstNumber(text, /half[- ]life\s*(?:of|=|is)?\s*(\d+(?:\.\d+)?)/i));
    set("time", firstNumber(text, /(?:after|for|elapsed)\s*(\d+(?:\.\d+)?)/i));
  }

  return params;
}

function looksLikeDilution(text: string): boolean {
  return /dilut|molarity|concentration|stock solution/i.test(text);
}

export function pickEngine(question: string, subject?: Subject): {engine: string; exact: boolean} {
  const text = question.toLowerCase();
  const mentions = findChemicalMentions(question);
  if (looksLikeDilution(text)) {
    return {engine: "solution", exact: true};
  }
  if ((subject === undefined || subject === "chemistry") && mentions.length >= 2) {
    return {engine: "reaction", exact: true};
  }

  for (const engine of ENGINE_PRIORITY) {
    if (engine === "reaction" && mentions.length < 2) continue;
    if (ENGINE_KEYWORDS[engine]?.some((keyword) => text.includes(keyword))) {
      return {engine, exact: true};
    }
  }

  if (subject) return {engine: SUBJECT_FALLBACK[subject], exact: false};
  return {engine: "", exact: false};
}

function titleFromQuestion(question: string): string {
  const clean = question.trim().replace(/[?.!]+$/, "");
  if (!clean) return "A2S simulation";
  return clean.charAt(0).toUpperCase() + clean.slice(1);
}

function chooseKnowledge(question: string, engine: string, subject: Subject, explicit?: string[]): string[] {
  if (explicit && explicit.length > 0) {
    return explicit.filter((id) => Boolean(getTopic(id)));
  }
  const found = searchKnowledge(question, 6).filter(
    (topic) => topic.engines.includes(engine) || topic.subject === subject,
  );
  const ids = found.map((topic) => topic.id);
  if (ids.length > 0) return ids.slice(0, 4);
  return getEngine(engine).knowledge;
}

export function composeReactionSpec(question: string, options: AnswerOptions = {}): SimulationSpec | undefined {
  const mentions = findChemicalMentions(question);
  if (mentions.length < 2) return undefined;
  const [a, b] = mentions;
  const amounts = moles(question);
  const volume = volumes(question)[0];

  const params: Record<string, ParamValue> = {
    chemicalA: a.id,
    chemicalB: b.id,
    ...(amounts[0] !== undefined ? {amountA: amounts[0]} : {}),
    ...(amounts[1] !== undefined ? {amountB: amounts[1]} : {}),
    ...(volume !== undefined ? {volume} : {}),
    ...options.params,
  };

  return normaliseSpec({
    engine: "reaction",
    subject: "chemistry",
    title: options.title ?? `Mix ${a.name} and ${b.name}`,
    question,
    params,
    knowledge: options.knowledge ?? getEngine("reaction").knowledge,
  });
}

function runSpec(spec: SimulationSpec): SimulationResult {
  return getEngine(spec.engine).run(spec);
}

export function answerQuestion(question: string, options: AnswerOptions = {}): A2SAnswer {
  const text = question.trim();
  if (!text) {
    throw new A2SError("NO_SIMULATION", "Ask a question that describes a situation or an amount.");
  }

  const subject = options.subject ?? detectSubject(text);
  const issues: string[] = [];

  if (options.engine) {
    const engine = getEngine(options.engine);
    const extracted = extractParams(engine.id, text);
    if (engine.id === "reaction") {
      const [a, b] = findChemicalMentions(text);
      if (a) extracted.chemicalA = a.id;
      if (b) extracted.chemicalB = b.id;
    }
    const spec = normaliseSpec({
      engine: engine.id,
      subject: options.subject ?? engine.subject,
      title: options.title ?? titleFromQuestion(text),
      question: text,
      params: {...extracted, ...options.params},
      knowledge: chooseKnowledge(text, engine.id, options.subject ?? engine.subject, options.knowledge),
    });
    return {spec, result: runSpec(spec), issues};
  }

  if ((!subject || subject === "chemistry") && !looksLikeDilution(text) && findChemicalMentions(text).length >= 2) {
    const spec = composeReactionSpec(text, options);
    if (spec) {
      return {spec, result: runSpec(spec), issues};
    }
  }

  const picked = pickEngine(text, subject);
  if (!picked.engine) {
    throw new A2SError("NO_SIMULATION", "A2S could not choose an engine for this question.", [
      "Name a subject or use concrete words such as force, circuit, mix, population or sort.",
      "You can also pass options.engine to choose an engine directly.",
    ]);
  }

  if (!picked.exact) {
    issues.push(`No exact keyword match. Used the ${getEngine(picked.engine).title} engine.`);
  }

  const engine = getEngine(picked.engine);
  const resolvedSubject = subject ?? engine.subject;
  const params = {...extractParams(engine.id, text), ...options.params};
  const spec = normaliseSpec({
    engine: engine.id,
    subject: resolvedSubject,
    title: options.title ?? titleFromQuestion(text),
    question: text,
    params,
    knowledge: chooseKnowledge(text, engine.id, resolvedSubject, options.knowledge),
  });

  return {spec, result: runSpec(spec), issues};
}

export {extractParams};
