import {getEngine, normaliseSpec} from "./catalog";
import type {SimulationResult, SimulationSpec, Subject} from "./protocol/types";

export type PresetAccent = "brand" | "mint" | "sky" | "sun";

/**
 * A ready-to-use A2S simulation element.
 *
 * Each preset is a valid spec plus the small amount of display data the gallery
 * needs. Anyone can copy the spec, or call `runPreset` to get the same result
 * the gallery shows.
 */
export type SimulationPreset = {
  id: string;
  title: string;
  tagline: string;
  subject: Subject;
  engine: string;
  question: string;
  tags: string[];
  accent: PresetAccent;
  /** Value keys to show first in the stage. */
  metrics: string[];
  spec: SimulationSpec;
};

type PresetInput = Omit<SimulationPreset, "spec"> & {
  spec: Record<string, unknown>;
};

function preset(input: PresetInput): SimulationPreset {
  const spec = normaliseSpec({...input.spec, id: `preset-${input.id}`});
  return {
    ...input,
    subject: spec.subject,
    engine: spec.engine,
    spec,
  };
}

export const SIMULATION_PRESETS: SimulationPreset[] = [
  preset({
    id: "vinegar-baking-soda",
    title: "Baking soda and vinegar",
    tagline: "Mix an acid with a bicarbonate. The foam is carbon dioxide.",
    subject: "chemistry",
    engine: "reaction",
    question: "What happens when I mix vinegar and baking soda?",
    tags: ["acid", "base", "gas", "fizz", "CO₂"],
    accent: "mint",
    metrics: ["products", "pH", "gas", "temperature"],
    spec: {
      engine: "reaction",
      title: "Baking soda and vinegar",
      question: "What happens when I mix vinegar and baking soda?",
      params: {
        chemicalA: "vinegar",
        chemicalB: "baking soda",
        amountA: 0.02,
        amountB: 0.02,
        volume: 0.1,
      },
    },
  }),
  preset({
    id: "copper-hydroxide",
    title: "Blue copper hydroxide",
    tagline: "Two clear solutions meet and a blue solid drops out.",
    subject: "chemistry",
    engine: "reaction",
    question: "What happens when I mix copper sulfate and sodium hydroxide?",
    tags: ["precipitate", "copper", "base", "insoluble"],
    accent: "sky",
    metrics: ["products", "precipitate", "limitingReagent", "temperature"],
    spec: {
      engine: "reaction",
      title: "Blue copper hydroxide",
      question: "What happens when I mix copper sulfate and sodium hydroxide?",
      params: {
        chemicalA: "copper sulfate",
        chemicalB: "sodium hydroxide",
        amountA: 0.01,
        amountB: 0.02,
        volume: 0.1,
      },
    },
  }),
  preset({
    id: "silver-chloride",
    title: "White silver chloride",
    tagline: "The classic test for chloride ions, drawn as a white cloud.",
    subject: "chemistry",
    engine: "reaction",
    question: "What happens when I mix silver nitrate and sodium chloride?",
    tags: ["precipitate", "silver", "chloride", "test"],
    accent: "sun",
    metrics: ["products", "precipitate", "limitingReagent", "type"],
    spec: {
      engine: "reaction",
      title: "White silver chloride",
      question: "What happens when I mix silver nitrate and sodium chloride?",
      params: {
        chemicalA: "silver nitrate",
        chemicalB: "sodium chloride",
        amountA: 0.01,
        amountB: 0.01,
        volume: 0.1,
      },
    },
  }),
  preset({
    id: "projectile-target",
    title: "Hit the target",
    tagline: "Launch at 45° and see why the same angle does not always win.",
    subject: "physics",
    engine: "projectile",
    question: "A ball is launched at 45 degrees and 24 m/s. Does it hit a target 58.8 m away?",
    tags: ["projectile", "range", "trajectory", "gravity"],
    accent: "brand",
    metrics: ["range", "maxHeight", "flightTime", "hit"],
    spec: {
      engine: "projectile",
      title: "Hit the target",
      question: "A ball is launched at 45 degrees and 24 m/s. Does it hit a target 58.8 m away?",
      params: {angle: 45, speed: 24, gravity: 9.8, height: 0, target: 58.8},
      goal: {kind: "reach", prompt: "Land on the target", target: 58.8},
    },
  }),
  preset({
    id: "balance-beam",
    title: "Balance the beam",
    tagline: "A lighter mass farther from the pivot can match a heavier one.",
    subject: "physics",
    engine: "balance",
    question: "Can 4 kg at 1.5 m balance 6 kg at 1 m?",
    tags: ["torque", "moment", "lever", "equilibrium"],
    accent: "sun",
    metrics: ["leftTorque", "rightTorque", "netTorque", "balanced"],
    spec: {
      engine: "balance",
      title: "Balance the beam",
      question: "Can 4 kg at 1.5 m balance 6 kg at 1 m?",
      params: {leftMass: 4, rightMass: 6, leftDistance: 1.5, rightDistance: 1, gravity: 9.8},
    },
  }),
  preset({
    id: "pendulum-swing",
    title: "Time a pendulum",
    tagline: "Length sets the period. The mass of the bob does not.",
    subject: "physics",
    engine: "pendulum",
    question: "How long does a 1 m pendulum take for one full swing?",
    tags: ["pendulum", "period", "simple harmonic"],
    accent: "mint",
    metrics: ["period", "frequency", "maxSpeed", "maxHeight"],
    spec: {
      engine: "pendulum",
      title: "Time a pendulum",
      question: "How long does a 1 m pendulum take for one full swing?",
      params: {length: 1, gravity: 9.8, amplitude: 25},
    },
  }),
  preset({
    id: "series-circuit",
    title: "Series circuit",
    tagline: "One path, one current. The voltages add up.",
    subject: "physics",
    engine: "circuit",
    question: "What current flows when 9 V drives 10 Ω and 20 Ω in series?",
    tags: ["circuit", "current", "voltage", "resistor"],
    accent: "sky",
    metrics: ["current", "equivalentResistance", "power", "voltageDrop1"],
    spec: {
      engine: "circuit",
      title: "Series circuit",
      question: "What current flows when 9 V drives 10 Ω and 20 Ω in series?",
      params: {voltage: 9, r1: 10, r2: 20, r3: 0, mode: "series"},
    },
  }),
  preset({
    id: "ideal-gas",
    title: "Heat an ideal gas",
    tagline: "Pressure rises with temperature when the volume is fixed.",
    subject: "chemistry",
    engine: "gas",
    question: "What is the pressure of 1 mol of gas at 350 K in 24.5 L?",
    tags: ["ideal gas", "pressure", "temperature", "moles"],
    accent: "brand",
    metrics: ["pressure", "pressureKpa", "molarVolume", "temperature"],
    spec: {
      engine: "gas",
      title: "Heat an ideal gas",
      question: "What is the pressure of 1 mol of gas at 350 K in 24.5 L?",
      params: {moles: 1, temperature: 350, volume: 24.5},
    },
  }),
  preset({
    id: "wave-speed",
    title: "Ride a wave",
    tagline: "Frequency times wavelength gives the speed.",
    subject: "physics",
    engine: "waves",
    question: "What is the speed of a 2.5 Hz wave with a 1.2 m wavelength?",
    tags: ["wave", "frequency", "wavelength", "speed"],
    accent: "mint",
    metrics: ["speed", "period", "wavelength", "frequency"],
    spec: {
      engine: "waves",
      title: "Ride a wave",
      question: "What is the speed of a 2.5 Hz wave with a 1.2 m wavelength?",
      params: {frequency: 2.5, wavelength: 1.2, amplitude: 0.8},
    },
  }),
  preset({
    id: "population-growth",
    title: "Grow a population",
    tagline: "Fast growth, then a slowdown near the carrying capacity.",
    subject: "biology",
    engine: "population",
    question: "How does a population of 20 grow with a carrying capacity of 800?",
    tags: ["population", "logistic", "carrying capacity", "ecology"],
    accent: "mint",
    metrics: ["final", "carryingCapacity", "doublingTime", "maximumGrowthPerStep"],
    spec: {
      engine: "population",
      title: "Grow a population",
      question: "How does a population of 20 grow with a carrying capacity of 800?",
      params: {initial: 20, growthRate: 0.35, carryingCapacity: 800, time: 24},
    },
  }),
  preset({
    id: "quadratic-parabola",
    title: "Plot a parabola",
    tagline: "Roots, vertex and the sign of the discriminant.",
    subject: "mathematics",
    engine: "function",
    question: "Where does y = x² − 4x + 1 cross the x-axis?",
    tags: ["quadratic", "parabola", "roots", "vertex"],
    accent: "sun",
    metrics: ["roots", "vertexX", "vertexY", "discriminant"],
    spec: {
      engine: "function",
      title: "Plot a parabola",
      question: "Where does y = x² − 4x + 1 cross the x-axis?",
      params: {a: 1, b: -4, c: 1, xMin: -2, xMax: 6},
    },
  }),
  preset({
    id: "selection-sort",
    title: "Sort a short list",
    tagline: "Count the inversions before the algorithm moves a bar.",
    subject: "computing",
    engine: "sorting",
    question: "Sort 7, 2, 9, 4, 1 and count the work.",
    tags: ["sorting", "inversions", "algorithm", "comparisons"],
    accent: "sky",
    metrics: ["inversions", "comparisons", "swaps", "sorted"],
    spec: {
      engine: "sorting",
      title: "Sort a short list",
      question: "Sort 7, 2, 9, 4, 1 and count the work.",
      params: {data: "7, 2, 9, 4, 1"},
    },
  }),
  preset({
    id: "half-life",
    title: "Wait three half-lives",
    tagline: "Half of what remains decays again. The curve never reaches zero.",
    subject: "physics",
    engine: "decay",
    question: "How much of an 80 g sample remains after 18 days with a 6 day half-life?",
    tags: ["half-life", "radioactive", "decay", "exponential"],
    accent: "brand",
    metrics: ["remaining", "halfLives", "fractionRemaining", "initial"],
    spec: {
      engine: "decay",
      title: "Wait three half-lives",
      question: "How much of an 80 g sample remains after 18 days with a 6 day half-life?",
      params: {initial: 80, halfLife: 6, time: 18, amountUnit: "g", timeUnit: "days"},
    },
  }),
  preset({
    id: "carbon-dating",
    title: "Carbon-14 decay",
    tagline: "Two half-lives leave one quarter of the original carbon-14.",
    subject: "earth-space",
    engine: "decay",
    question: "What percentage of carbon-14 remains after 11,460 years?",
    tags: ["carbon dating", "half-life", "archaeology", "earth science"],
    accent: "sun",
    metrics: ["remaining", "halfLives", "fractionRemaining", "halfLife"],
    spec: {
      engine: "decay",
      subject: "earth-space",
      title: "Carbon-14 decay",
      question: "What percentage of carbon-14 remains after 11,460 years?",
      params: {initial: 100, halfLife: 5730, time: 11460, amountUnit: "%", timeUnit: "years"},
    },
  }),
  preset({
    id: "copper-sulfate-dilution",
    title: "Dilute a solution",
    tagline: "Add solvent, keep the moles, watch the concentration fall.",
    subject: "chemistry",
    engine: "solution",
    question: "What is the concentration after 20 mL of 2 M copper sulfate is diluted to 100 mL?",
    tags: ["dilution", "concentration", "molarity", "solution"],
    accent: "sky",
    metrics: ["finalConcentration", "dilutionFactor", "finalVolume", "molesOfSolute"],
    spec: {
      engine: "solution",
      title: "Dilute a solution",
      question: "What is the concentration after 20 mL of 2 M copper sulfate is diluted to 100 mL?",
      params: {stockConcentration: 2, stockVolume: 20, addedVolume: 80, solute: "copper sulfate"},
    },
  }),
];

const PRESET_BY_ID = new Map(SIMULATION_PRESETS.map((item) => [item.id, item]));

export function getSimulationPreset(id: string): SimulationPreset | undefined {
  return PRESET_BY_ID.get(id);
}

export function runPreset(id: string): {
  preset: SimulationPreset;
  result: SimulationResult;
} | undefined {
  const preset = getSimulationPreset(id);
  if (!preset) return undefined;
  return {preset, result: getEngine(preset.spec.engine).run(preset.spec)};
}

export function presetSummary(): Array<{
  id: string;
  title: string;
  tagline: string;
  subject: Subject;
  engine: string;
  tags: string[];
}> {
  return SIMULATION_PRESETS.map(({id, title, tagline, subject, engine, tags}) => ({
    id,
    title,
    tagline,
    subject,
    engine,
    tags,
  }));
}
