import type {SimulationSeries} from "../protocol/types";
import type {ScenarioSummary} from "./corpus";
import type {ModelDefinition, RunContext} from "./modelRegistry";
import {clockScene} from "./shapes";

/**
 * A trusted pendulum motion model outside the 2,800-row corpus.
 *
 * The period model answers "how long is one swing?". This model answers "how
 * does the swing work?" with the angle over time, the maximum speed, the
 * maximum height and the total energy. It uses the small-angle solution, so
 * the period and the motion trace agree with each other.
 */

const clamp = (value: number, min: number, max: number): number =>
  Math.min(max, Math.max(min, value));

function round(value: number, digits: number): number {
  const factor = 10 ** digits;
  return Math.round(value * factor) / factor;
}

export const PENDULUM_MOTION_MODEL: ModelDefinition = {
  id: "physics.waves.pendulum-motion",
  subject: "physics",
  subcategory: "waves",
  family: "analytical",
  title: "Pendulum motion",
  description: "How a pendulum swings: angle, speed and energy over time.",
  equation: "θ(t) = θ₀ cos(√(g/L) t); v_max = θ₀√(gL); E = mgL(1 − cos θ₀)",
  solver: "analytical-expression",
  inputs: [
    {
      key: "length",
      label: "Length",
      kind: "number",
      defaultValue: 1,
      unit: "m",
      min: 0.1,
      max: 20,
      step: 0.1,
      description: "Length of the pendulum string (0.1–20 m).",
      required: true,
    },
    {
      key: "gravity",
      label: "Gravity",
      kind: "number",
      defaultValue: 9.81,
      unit: "m/s²",
      min: 1,
      max: 20,
      step: 0.01,
      description: "Gravitational acceleration.",
      required: true,
    },
    {
      key: "angle",
      label: "Starting angle",
      kind: "number",
      defaultValue: 30,
      unit: "deg",
      min: 1,
      max: 30,
      step: 1,
      description: "Small-angle release angle (1–30°).",
      required: true,
    },
    {
      key: "mass",
      label: "Bob mass",
      kind: "number",
      defaultValue: 1,
      unit: "kg",
      min: 0.1,
      max: 10,
      step: 0.1,
      description: "Mass of the pendulum bob.",
      required: true,
    },
    {
      key: "time",
      label: "Time shown",
      kind: "number",
      defaultValue: 4,
      unit: "s",
      min: 1,
      max: 10,
      step: 0.5,
      description: "Length of the motion trace (1–10 s).",
      required: true,
    },
  ],
  outputs: [
    {key: "period", label: "Period", unit: "s", digits: 3},
    {key: "maxSpeed", label: "Maximum speed", unit: "m/s", digits: 3},
    {key: "maxHeight", label: "Maximum height", unit: "m", digits: 3},
    {key: "energy", label: "Total energy", unit: "J", digits: 3},
  ],
  visualization: {
    kind: "line",
    title: "Angle over time",
    xVariable: "time",
    yExpression: "rad(angle)*cos(sqrt(gravity/length)*time)",
    from: 0,
    to: 4,
    points: 80,
    xLabel: "time (s)",
    yLabel: "angle (rad)",
    xUnit: "s",
  },
  assumptions: [
    "The string is massless and does not stretch.",
    "The bob is a point mass.",
    "The starting angle is 30° or less, so the small-angle period is a close estimate.",
    "Friction and air resistance are ignored.",
  ],
  limitations: [
    "Angles above 30° need a numerical solution; this model stays in the small-angle limit.",
    "Friction and air resistance make the real swing decay.",
    "The model does not include a driving force or a spring.",
  ],
  provenance: [
    {
      source: "OpenStax College Physics",
      note: "Simple pendulum kinematics, period and energy in the small-angle limit.",
    },
  ],
  run: (inputs, context: RunContext) => {
    const length = clamp(Number(inputs.length) || 1, 0.1, 20);
    const gravity = clamp(Number(inputs.gravity) || 9.81, 1, 20);
    const angle = clamp(Number(inputs.angle) || 30, 1, 30);
    const mass = clamp(Number(inputs.mass) || 1, 0.1, 10);
    const endTime = clamp(Number(inputs.time) || 4, 1, 10);
    const angleRad = (angle * Math.PI) / 180;
    const omega = Math.sqrt(gravity / length);
    const period = (2 * Math.PI) / omega;
    const maxSpeed = angleRad * Math.sqrt(gravity * length);
    const maxHeight = length * (1 - Math.cos(angleRad));
    const energy = mass * gravity * maxHeight;
    const steps = 80;
    const points: Array<{x: number; y: number}> = [];

    for (let index = 0; index <= steps; index += 1) {
      context.checkpoint(1);
      const time = (endTime * index) / steps;
      points.push({x: time, y: angleRad * Math.cos(omega * time)});
    }

    const series: SimulationSeries = {
      xLabel: "time (s)",
      yLabel: "angle (rad)",
      points,
    };
    const last = points[points.length - 1] ?? {x: 0, y: angleRad};
    const scene = clockScene({
      angle: last.y,
      time: last.x,
      maxAngle: angleRad,
      period,
      title: "Pendulum clock",
    });

    return {
      values: {
        period: round(period, 3),
        maxSpeed: round(maxSpeed, 3),
        maxHeight: round(maxHeight, 3),
        energy: round(energy, 3),
        length: round(length, 3),
        gravity: round(gravity, 3),
        angle: round(angle, 3),
        mass: round(mass, 3),
        time: round(endTime, 3),
      },
      series,
      scene,
      headline: `Period: ${round(period, 3)} s. The bob reaches ${round(maxSpeed, 3)} m/s.`,
      summary: `A ${round(length, 2)} m pendulum released at ${round(angle, 1)}° swings with a period of ${round(period, 3)} s. This small-angle model follows a cosine curve; the speed is highest at the bottom and zero at the ends.`,
      observations: [
        {
          label: "Period",
          detail: `${round(period, 3)} s for a ${round(length, 2)} m string.`,
          kind: "value",
        },
        {
          label: "Maximum speed",
          detail: `${round(maxSpeed, 3)} m/s at the lowest point.`,
          kind: "value",
        },
        {
          label: "Maximum height",
          detail: `${round(maxHeight, 3)} m above the lowest point.`,
          kind: "value",
        },
        {
          label: "Total energy",
          detail: `${round(energy, 3)} J for a ${round(mass, 2)} kg bob.`,
          kind: "value",
        },
      ],
      steps: steps + 1,
      iterations: steps,
    };
  },
};

/** A studio summary for the pendulum motion model. It is not a corpus row. */
export const PENDULUM_MOTION_SCENARIO: ScenarioSummary = {
  id: PENDULUM_MOTION_MODEL.id,
  title: "Pendulum motion",
  question: "How does a pendulum swing?",
  subject: "physics",
  subcategory: "waves",
  modelId: PENDULUM_MOTION_MODEL.id,
  solverId: PENDULUM_MOTION_MODEL.solver,
  difficulty: "core",
  tags: ["pendulum", "motion", "swing", "oscillation", "energy", "period"],
  equation: PENDULUM_MOTION_MODEL.equation,
  visualization: "line",
};
