import {
  A2SError,
  A2S_VERSION,
  SUBJECTS,
  type EngineDefinition,
  type ParamSpec,
  type ParamValue,
  type SimulationResult,
  type SimulationSpec,
  type Subject,
} from "./protocol/types";
import {runReaction, runSolution} from "./engines/matter";
import {runBalance, runPendulum, runProjectile} from "./engines/mechanics";
import {runCircuit, runGas, runWaves} from "./engines/electricity";
import {runDecay, runFunction, runPopulation, runSorting} from "./engines/systems";
import {getTopic} from "./knowledge";

function num(
  key: string,
  label: string,
  defaultValue: number,
  description: string,
  unit?: string,
  min?: number,
  max?: number,
  step?: number,
): ParamSpec {
  return {key, label, kind: "number", defaultValue, description, unit, min, max, step};
}

function str(key: string, label: string, defaultValue: string, description: string): ParamSpec {
  return {key, label, kind: "string", defaultValue, description};
}

function choice(
  key: string,
  label: string,
  defaultValue: string,
  description: string,
  options: readonly string[],
): ParamSpec {
  return {key, label, kind: "enum", defaultValue, description, options};
}

export const ENGINES: EngineDefinition[] = [
  {
    id: "projectile",
    subject: "physics",
    title: "Projectile motion",
    tagline: "Launch a ball and find where it lands.",
    description: "A projectile under constant gravity. Use it for range, height, flight time and target practice.",
    tags: ["projectile", "launch", "range", "trajectory", "angle", "gravity", "motion"],
    teaches: ["parabolic motion", "horizontal and vertical components", "range equation"],
    completion: "Model the ball as a point with no air resistance. Report range, peak height and flight time.",
    params: [
      num("angle", "Launch angle", 45, "Angle above the horizontal.", "°", 0, 90, 1),
      num("speed", "Launch speed", 24, "Initial speed of the ball.", "m/s", 1, 100, 1),
      num("gravity", "Gravity", 9.8, "Gravitational field strength.", "m/s²", 1, 25, 0.1),
      num("height", "Launch height", 0, "Height of the launch point above the ground.", "m", 0, 50, 1),
      num("target", "Target distance", 22, "Distance to the target. Set 0 to hide the target.", "m", 0, 200, 1),
    ],
    outputs: ["range", "maxHeight", "flightTime", "impactSpeed", "hit"],
    knowledge: ["phys-projectile", "phys-motion", "phys-gravitation"],
    run: runProjectile,
  },
  {
    id: "balance",
    subject: "physics",
    title: "Balance beam",
    tagline: "Place two weights and test the turning effect.",
    description: "A beam on a pivot. Mass and distance set the torque on each side.",
    tags: ["balance", "torque", "moment", "lever", "mass", "pivot"],
    teaches: ["torque", "moments", "equilibrium"],
    completion: "Balance happens when the clockwise and anticlockwise torques are equal.",
    params: [
      num("leftMass", "Left mass", 4, "Mass on the left side.", "kg", 0.1, 50, 0.1),
      num("rightMass", "Right mass", 6, "Mass on the right side.", "kg", 0.1, 50, 0.1),
      num("leftDistance", "Left distance", 1, "Distance from the pivot to the left mass.", "m", 0.1, 2, 0.05),
      num("rightDistance", "Right distance", 1, "Distance from the pivot to the right mass.", "m", 0.1, 2, 0.05),
      num("gravity", "Gravity", 9.8, "Gravitational field strength.", "m/s²", 1, 25, 0.1),
    ],
    outputs: ["leftTorque", "rightTorque", "netTorque", "balanced"],
    knowledge: ["phys-torque", "phys-newton-laws"],
    run: runBalance,
  },
  {
    id: "pendulum",
    subject: "physics",
    title: "Pendulum",
    tagline: "Time a swing and change its length.",
    description: "A simple pendulum with small-angle motion. The period depends on length and gravity.",
    tags: ["pendulum", "swing", "period", "oscillation", "frequency", "simple harmonic"],
    teaches: ["period", "frequency", "simple harmonic motion", "energy transfer"],
    completion: "Use T = 2π√(L/g) for small angles and explain why mass does not change the period.",
    params: [
      num("length", "Length", 1, "Length of the pendulum string.", "m", 0.1, 5, 0.1),
      num("gravity", "Gravity", 9.8, "Gravitational field strength.", "m/s²", 1, 25, 0.1),
      num("amplitude", "Amplitude", 20, "Angle from the vertical at release. Small-angle model.", "°", 1, 30, 1),
    ],
    outputs: ["period", "frequency", "maxSpeed", "maxHeight"],
    knowledge: ["phys-pendulum", "phys-energy", "phys-motion"],
    run: runPendulum,
  },
  {
    id: "circuit",
    subject: "physics",
    title: "Resistor circuit",
    tagline: "Connect resistors and measure current.",
    description: "Two or three resistors in series or parallel across a battery. Uses Ohm's law and power.",
    tags: ["circuit", "resistor", "current", "voltage", "ohm", "series", "parallel", "power"],
    teaches: ["Ohm's law", "series and parallel resistance", "electrical power"],
    completion: "Report equivalent resistance, current, voltage drops and power.",
    params: [
      num("voltage", "Battery voltage", 9, "Voltage of the battery.", "V", 0.1, 240, 0.1),
      num("r1", "Resistor 1", 10, "Resistance of the first resistor.", "Ω", 0.01, 10000, 0.01),
      num("r2", "Resistor 2", 10, "Resistance of the second resistor.", "Ω", 0.01, 10000, 0.01),
      num("r3", "Resistor 3", 0, "Optional third resistor. Set 0 to leave it out.", "Ω", 0, 10000, 0.01),
      choice("mode", "Connection", "series", "Series keeps one current path. Parallel adds branches.", ["series", "parallel"]),
    ],
    outputs: ["equivalentResistance", "current", "power", "voltageDrop1", "voltageDrop2", "voltageDrop3"],
    knowledge: ["phys-electricity", "phys-energy"],
    run: runCircuit,
  },
  {
    id: "gas",
    subject: "chemistry",
    title: "Ideal gas",
    tagline: "Change amount, temperature or volume and read the pressure.",
    description: "The ideal gas law PV = nRT, with an isothermal pressure-volume curve.",
    tags: ["gas", "pressure", "volume", "temperature", "moles", "ideal gas", "boyle", "charles"],
    teaches: ["ideal gas law", "pressure-volume relation", "absolute temperature"],
    completion: "Use kelvin for temperature and R = 0.082057 L·atm/(mol·K).",
    params: [
      num("moles", "Amount of gas", 1, "Number of moles.", "mol", 0.001, 100, 0.001),
      num("temperature", "Temperature", 298, "Absolute temperature.", "K", 1, 2000, 1),
      num("volume", "Volume", 22.4, "Volume of the container.", "L", 0.01, 1000, 0.1),
    ],
    outputs: ["pressure", "pressureKpa", "molarVolume"],
    knowledge: ["chem-gases", "chem-moles", "phys-pressure"],
    run: runGas,
  },
  {
    id: "waves",
    subject: "physics",
    title: "Wave",
    tagline: "Set frequency and wavelength, then find the speed.",
    description: "A travelling wave with a sine shape. Applies v = fλ.",
    tags: ["wave", "frequency", "wavelength", "speed", "amplitude", "sine", "sound", "light"],
    teaches: ["wave speed", "frequency", "wavelength", "period"],
    completion: "Speed equals frequency times wavelength. The medium sets the speed.",
    params: [
      num("frequency", "Frequency", 2, "Number of cycles each second.", "Hz", 0.01, 20000, 0.01),
      num("wavelength", "Wavelength", 1.5, "Distance between two crests.", "m", 0.01, 1000, 0.01),
      num("amplitude", "Amplitude", 1, "Height of the wave from the centre line.", "m", 0.01, 10, 0.01),
    ],
    outputs: ["speed", "period", "frequency", "wavelength"],
    knowledge: ["phys-waves", "phys-sound", "phys-light"],
    run: runWaves,
  },
  {
    id: "reaction",
    subject: "chemistry",
    title: "Chemical reaction",
    tagline: "Mix two chemicals and see what happens.",
    description: "Mix two named chemicals from the A2S reaction table. Reports products, observations, limiting reagent and pH when possible.",
    tags: ["reaction", "mix", "chemical", "acid", "base", "precipitate", "gas", "chemistry", "limiting reagent"],
    teaches: ["reaction types", "limiting reagent", "pH", "solubility", "gas tests"],
    completion: "Use the reaction table. Report the equation, observations, limiting reagent and safety.",
    params: [
      str("chemicalA", "Chemical A", "vinegar", "Name, formula or common alias. For example: vinegar, HCl or CuSO4."),
      str("chemicalB", "Chemical B", "baking_soda", "Name, formula or common alias. For example: baking soda, NaOH or AgNO3."),
      num("amountA", "Amount of A", 0.01, "Amount of chemical A in moles.", "mol", 0.0001, 10, 0.0001),
      num("amountB", "Amount of B", 0.01, "Amount of chemical B in moles.", "mol", 0.0001, 10, 0.0001),
      num("volume", "Total volume", 0.1, "Volume used for the pH estimate.", "L", 0.001, 10, 0.001),
    ],
    outputs: ["equation", "products", "observations", "limitingReagent", "pH", "gas", "precipitate"],
    knowledge: [
      "chem-reactions",
      "chem-acids-bases",
      "chem-neutralisation",
      "chem-precipitation",
      "chem-gases",
      "chem-limiting-reagent",
      "chem-energy",
      "chem-indicators",
    ],
    run: runReaction,
  },
  {
    id: "solution",
    subject: "chemistry",
    title: "Dilution",
    tagline: "Add solvent and watch the concentration fall.",
    description: "Dilute a stock solution and compare concentration before and after. Uses C₁V₁ = C₂V₂.",
    tags: ["dilution", "solution", "concentration", "molarity", "volume", "chemistry"],
    teaches: ["concentration", "dilution", "conservation of moles"],
    completion: "The moles of solute stay the same. Use C₁V₁ = C₂V₂.",
    params: [
      num("stockConcentration", "Stock concentration", 1, "Concentration of the starting solution.", "M", 0, 20, 0.01),
      num("stockVolume", "Stock volume", 25, "Volume of the starting solution.", "mL", 0.1, 2000, 0.1),
      num("addedVolume", "Added solvent", 75, "Volume of solvent added.", "mL", 0, 2000, 0.1),
      str("solute", "Solute name", "copper sulfate", "Name used in the label and explanation."),
    ],
    outputs: ["finalConcentration", "finalVolume", "dilutionFactor", "molesOfSolute"],
    knowledge: ["chem-solutions", "chem-moles", "chem-stoichiometry"],
    run: runSolution,
  },
  {
    id: "population",
    subject: "biology",
    title: "Population growth",
    tagline: "Grow a population until resources limit it.",
    description: "A logistic population model with a carrying capacity.",
    tags: ["population", "ecology", "growth", "carrying capacity", "logistic", "biology"],
    teaches: ["exponential growth", "carrying capacity", "limiting factors"],
    completion: "Growth is fast at first, then slows as the population nears the carrying capacity.",
    params: [
      num("initial", "Initial population", 10, "Starting number of individuals.", "individuals", 1, 1000000, 1),
      num("growthRate", "Growth rate", 0.4, "Intrinsic growth rate per time unit.", "per unit", -2, 2, 0.01),
      num("carryingCapacity", "Carrying capacity", 500, "Largest population the environment can support.", "individuals", 1, 10000000, 1),
      num("time", "Time", 20, "Length of the simulation.", "time units", 1, 500, 1),
    ],
    outputs: ["final", "fractionOfCapacity", "maximumGrowthPerStep", "doublingTime"],
    knowledge: ["bio-ecosystems", "bio-evolution", "math-functions"],
    run: runPopulation,
  },
  {
    id: "function",
    subject: "mathematics",
    title: "Quadratic function",
    tagline: "Plot a parabola and find its roots.",
    description: "Plot y = ax² + bx + c, with roots, vertex and discriminant.",
    tags: ["quadratic", "parabola", "roots", "vertex", "discriminant", "function", "graph"],
    teaches: ["quadratic formula", "discriminant", "vertex form", "graph shape"],
    completion: "Use x = (−b ± √(b²−4ac)) / 2a and x = −b/2a for the vertex.",
    params: [
      num("a", "a", 1, "Coefficient of x².", "", -10, 10, 0.1),
      num("b", "b", -2, "Coefficient of x.", "", -20, 20, 0.1),
      num("c", "c", -1, "Constant term.", "", -20, 20, 0.1),
      num("xMin", "x minimum", -5, "Left edge of the plot.", "", -50, 50, 0.5),
      num("xMax", "x maximum", 5, "Right edge of the plot.", "", -50, 50, 0.5),
    ],
    outputs: ["roots", "vertexX", "vertexY", "discriminant", "opens"],
    knowledge: ["math-quadratics", "math-functions", "math-graphs"],
    run: runFunction,
  },
  {
    id: "sorting",
    subject: "computing",
    title: "Sorting",
    tagline: "Sort a short list and count the work.",
    description: "Selection sort with inversion, comparison and swap counts.",
    tags: ["sorting", "algorithm", "inversions", "comparisons", "selection sort", "computing"],
    teaches: ["algorithm steps", "inversions", "quadratic time"],
    completion: "Count inversions and comparisons. Explain why selection sort is O(n²).",
    params: [
      str("data", "List", "5, 3, 8, 1, 4", "Comma-separated numbers. Two to eight items."),
    ],
    outputs: ["inversions", "comparisons", "swaps", "sorted"],
    knowledge: ["cs-sorting", "cs-algorithms", "cs-complexity"],
    run: runSorting,
  },
  {
    id: "decay",
    subject: "physics",
    title: "Half-life decay",
    tagline: "Watch a sample halve again and again.",
    description: "Exponential decay with a fixed half-life. Also fits cooling, medicine and carbon dating.",
    tags: ["decay", "half-life", "radioactive", "exponential", "carbon dating", "physics"],
    teaches: ["half-life", "exponential decay", "fraction remaining"],
    completion: "After n half-lives, (1/2)^n of the sample remains.",
    params: [
      num("initial", "Initial amount", 100, "Starting amount in any unit.", "units", 0.001, 1000000, 0.1),
      num("halfLife", "Half-life", 5, "Time for half the sample to decay.", "time units", 0.001, 100000, 0.1),
      num("time", "Elapsed time", 20, "Time to wait.", "time units", 0, 1000000, 0.1),
      str("amountUnit", "Amount unit", "", "Unit for the starting and remaining amount, such as g or %."),
      str("timeUnit", "Time unit", "time units", "Unit for the time axis and half-life, such as years or seconds."),
    ],
    outputs: ["remaining", "halfLives", "fractionRemaining", "amountUnit", "timeUnit"],
    knowledge: ["phys-radioactivity", "math-sequences", "math-functions"],
    run: runDecay,
  },
];

const ENGINE_BY_ID = new Map(ENGINES.map((engine) => [engine.id, engine]));

export function getEngine(id: string): EngineDefinition {
  const engine = ENGINE_BY_ID.get(id);
  if (!engine) {
    throw new A2SError("UNKNOWN_ENGINE", `Unknown engine: ${id}`, [
      `Available engines: ${ENGINES.map((item) => item.id).join(", ")}.`,
    ]);
  }
  return engine;
}

export function listEngines(): Array<Pick<EngineDefinition, "id" | "subject" | "title" | "tagline" | "tags">> {
  return ENGINES.map(({id, subject, title, tagline, tags}) => ({id, subject, title, tagline, tags}));
}

export function enginesForSubject(subject: Subject): EngineDefinition[] {
  return ENGINES.filter((engine) => engine.subject === subject);
}

function checkParam(param: ParamSpec, value: ParamValue): string[] {
  const issues: string[] = [];
  if (param.kind === "number" || param.kind === "integer") {
    if (typeof value !== "number" || !Number.isFinite(value)) {
      issues.push(`${param.key} must be a number.`);
      return issues;
    }
    if (param.kind === "integer" && !Number.isInteger(value)) {
      issues.push(`${param.key} must be a whole number.`);
    }
    if (param.min !== undefined && value < param.min) {
      issues.push(`${param.key} must be at least ${param.min}.`);
    }
    if (param.max !== undefined && value > param.max) {
      issues.push(`${param.key} must be at most ${param.max}.`);
    }
  } else if (param.kind === "boolean") {
    if (typeof value !== "boolean") issues.push(`${param.key} must be true or false.`);
  } else if (param.kind === "enum") {
    if (typeof value !== "string" || !param.options?.includes(value)) {
      issues.push(`${param.key} must be one of: ${param.options?.join(", ")}.`);
    }
  } else if (typeof value !== "string") {
    issues.push(`${param.key} must be a string.`);
  }
  return issues;
}

function coerceParam(param: ParamSpec, raw: unknown): ParamValue | undefined {
  if (param.kind === "number" || param.kind === "integer") {
    const value = typeof raw === "string" ? Number(raw) : raw;
    return typeof value === "number" && Number.isFinite(value) ? value : undefined;
  }
  if (param.kind === "boolean") {
    if (typeof raw === "string") return raw === "true" ? true : raw === "false" ? false : undefined;
    return typeof raw === "boolean" ? raw : undefined;
  }
  if (typeof raw === "string") return raw;
  if (typeof raw === "number") return String(raw);
  return undefined;
}

export function validateSpec(spec: SimulationSpec): string[] {
  const issues: string[] = [];
  if (!spec || typeof spec !== "object") return ["The spec must be an object."];
  const engine = ENGINE_BY_ID.get(spec.engine);
  if (!engine) {
    issues.push(`Unknown engine: ${String(spec.engine)}.`);
    return issues;
  }
  if (!SUBJECTS.includes(spec.subject)) {
    issues.push(`Unknown subject: ${String(spec.subject)}.`);
  }
  if (typeof spec.title !== "string" || !spec.title.trim()) {
    issues.push("A title is required.");
  }
  const allowed = new Set(engine.params.map((param) => param.key));
  for (const key of Object.keys(spec.params ?? {})) {
    if (!allowed.has(key)) issues.push(`Unknown parameter for ${engine.id}: ${key}.`);
  }
  for (const param of engine.params) {
    const value = spec.params?.[param.key];
    if (value === undefined) {
      issues.push(`Missing parameter: ${param.key}.`);
      continue;
    }
    issues.push(...checkParam(param, value));
  }
  if (!Array.isArray(spec.entities)) {
    issues.push("Entities must be an array.");
  } else {
    for (const entity of spec.entities) {
      if (!entity || typeof entity.id !== "string" || typeof entity.kind !== "string") {
        issues.push("Each entity needs a string id and a string kind.");
        break;
      }
    }
  }
  if (!Array.isArray(spec.knowledge)) {
    issues.push("Knowledge must be an array of topic ids.");
  } else if (spec.knowledge.some((id) => typeof id !== "string" || !id.trim())) {
    issues.push("Each knowledge id must be a non-empty string.");
  } else {
    const unknown = spec.knowledge.filter((id) => !getTopic(id));
    if (unknown.length > 0) {
      issues.push(`Unknown knowledge id: ${unknown[0]}.`);
    }
  }
  if (spec.goal) {
    if (!["predict", "reach", "explain"].includes(spec.goal.kind)) {
      issues.push("Goal kind must be predict, reach or explain.");
    }
    if (typeof spec.goal.prompt !== "string" || !spec.goal.prompt.trim()) {
      issues.push("A goal needs a prompt.");
    }
    if (spec.goal.target !== undefined && !Number.isFinite(spec.goal.target)) {
      issues.push("A goal target must be a number.");
    }
  }
  return issues;
}

export function normaliseSpec(input: unknown): SimulationSpec {
  if (!input || typeof input !== "object") {
    throw new A2SError("INVALID_SPEC", "The spec must be an object.");
  }
  const raw = input as Record<string, unknown>;
  const engine = getEngine(String(raw.engine ?? ""));
  let subject: Subject = engine.subject;
  if (raw.subject !== undefined) {
    if (typeof raw.subject !== "string" || !SUBJECTS.includes(raw.subject as Subject)) {
      throw new A2SError("INVALID_SPEC", "Unknown subject.", [
        `subject must be one of: ${SUBJECTS.join(", ")}.`,
      ]);
    }
    subject = raw.subject as Subject;
  }
  const params: Record<string, ParamValue> = {};

  for (const param of engine.params) {
    const rawValue = (raw.params as Record<string, unknown> | undefined)?.[param.key];
    if (rawValue === undefined) {
      params[param.key] = param.defaultValue;
      continue;
    }
    const coerced = coerceParam(param, rawValue);
    if (coerced === undefined) {
      throw new A2SError("INVALID_SPEC", `Invalid value for ${param.key}.`, [
        `${param.key} must be a ${param.kind}.`,
      ]);
    }
    params[param.key] = coerced;
  }

  const providedParams = raw.params;
  if (providedParams && typeof providedParams === "object") {
    const known = new Set(engine.params.map((param) => param.key));
    const unknown = Object.keys(providedParams).filter((key) => !known.has(key));
    if (unknown.length > 0) {
      throw new A2SError("INVALID_SPEC", `Unknown parameter: ${unknown[0]}.`, [
        `Allowed parameters for ${engine.id}: ${engine.params.map((param) => param.key).join(", ")}.`,
      ]);
    }
  }

  const spec: SimulationSpec = {
    version: A2S_VERSION,
    id: typeof raw.id === "string" && raw.id.trim() ? raw.id : `sim-${engine.id}`,
    engine: engine.id,
    subject,
    title: typeof raw.title === "string" && raw.title.trim() ? raw.title : engine.title,
    question: typeof raw.question === "string" ? raw.question : undefined,
    params,
    entities: Array.isArray(raw.entities) ? (raw.entities as SimulationSpec["entities"]) : [],
    knowledge: Array.isArray(raw.knowledge)
      ? raw.knowledge.filter((item): item is string => typeof item === "string")
      : [...engine.knowledge],
    goal:
      raw.goal && typeof raw.goal === "object"
        ? (raw.goal as SimulationSpec["goal"])
        : undefined,
    seed: typeof raw.seed === "number" ? raw.seed : undefined,
  };

  const issues = validateSpec(spec);
  if (issues.length > 0) {
    throw new A2SError("INVALID_SPEC", "The simulation spec is not valid.", issues);
  }
  return spec;
}

export function runSimulation(input: unknown): {spec: SimulationSpec; result: SimulationResult} {
  const spec = normaliseSpec(input);
  const engine = getEngine(spec.engine);
  return {spec, result: engine.run(spec)};
}

export function catalogSummary(): string {
  return ENGINES.map(
    (engine) =>
      `- ${engine.id} (${engine.subject}): ${engine.tagline} Params: ${engine.params
        .map((param) => `${param.key}${param.unit ? ` (${param.unit})` : ""}`)
        .join(", ")}.`,
  ).join("\n");
}
