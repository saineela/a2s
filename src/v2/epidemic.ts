import type {SimulationSeries} from "../protocol/types";
import type {ScenarioSummary} from "./corpus";
import type {ModelDefinition, RunContext} from "./modelRegistry";

/**
 * A trusted outbreak model.
 *
 * The SIR equations track susceptible, infected, recovered and dead people.
 * The total population is closed, so the living population falls as deaths
 * accumulate. This is the model the studio must use for a disease outbreak:
 * exponential growth describes unchecked growth, not an outbreak with deaths.
 *
 * The model is a teaching model, not a forecast. It assumes even mixing, no
 * vaccination, no variants and constant rates.
 */

const clamp = (value: number, min: number, max: number): number =>
  Math.min(max, Math.max(min, value));

type State = {s: number; i: number; r: number; d: number};

function derivatives(state: State, beta: number, gamma: number, mu: number, n: number): State {
  const infection = (beta * state.s * state.i) / n;
  return {
    s: -infection,
    i: infection - (gamma + mu) * state.i,
    r: gamma * state.i,
    d: mu * state.i,
  };
}

function stepRk4(state: State, dt: number, beta: number, gamma: number, mu: number, n: number): State {
  const k1 = derivatives(state, beta, gamma, mu, n);
  const k2 = derivatives(
    {
      s: state.s + (dt / 2) * k1.s,
      i: state.i + (dt / 2) * k1.i,
      r: state.r + (dt / 2) * k1.r,
      d: state.d + (dt / 2) * k1.d,
    },
    beta,
    gamma,
    mu,
    n,
  );
  const k3 = derivatives(
    {
      s: state.s + (dt / 2) * k2.s,
      i: state.i + (dt / 2) * k2.i,
      r: state.r + (dt / 2) * k2.r,
      d: state.d + (dt / 2) * k2.d,
    },
    beta,
    gamma,
    mu,
    n,
  );
  const k4 = derivatives(
    {
      s: state.s + dt * k3.s,
      i: state.i + dt * k3.i,
      r: state.r + dt * k3.r,
      d: state.d + dt * k3.d,
    },
    beta,
    gamma,
    mu,
    n,
  );
  const next = {
    s: state.s + (dt / 6) * (k1.s + 2 * k2.s + 2 * k3.s + k4.s),
    i: state.i + (dt / 6) * (k1.i + 2 * k2.i + 2 * k3.i + k4.i),
    r: state.r + (dt / 6) * (k1.r + 2 * k2.r + 2 * k3.r + k4.r),
    d: state.d + (dt / 6) * (k1.d + 2 * k2.d + 2 * k3.d + k4.d),
  };
  return {
    s: Math.max(0, next.s),
    i: Math.max(0, next.i),
    r: Math.max(0, next.r),
    d: Math.max(0, next.d),
  };
}

const numberFormat = new Intl.NumberFormat("en-US", {maximumFractionDigits: 0});

function people(value: number): string {
  return numberFormat.format(Math.max(0, Math.round(value)));
}

function round(value: number, digits = 0): number {
  const factor = 10 ** digits;
  return Math.round(value * factor) / factor;
}

export const OUTBREAK_MODEL: ModelDefinition = {
  id: "biology.epidemiology.outbreak-sir",
  subject: "biology",
  subcategory: "epidemiology",
  family: "ode",
  title: "Epidemic outbreak with deaths",
  description:
    "A closed-population SIR outbreak. Active cases rise and fall while the living population falls as people die.",
  equation: "dS/dt = −βSI/N; dI/dt = βSI/N − (γ+μ)I; dR/dt = γI; dD/dt = μI",
  solver: "rk4",
  inputs: [
    {
      key: "population",
      label: "Population",
      kind: "number",
      defaultValue: 8000000000,
      unit: "individuals",
      min: 1000,
      max: 10000000000,
      step: 1000000,
      description: "Total people in the closed population.",
      required: true,
    },
    {
      key: "initialCases",
      label: "Initial cases",
      kind: "number",
      defaultValue: 1000,
      unit: "cases",
      min: 1,
      max: 100000000,
      step: 100,
      description: "People infected at the start of the run.",
      required: true,
    },
    {
      key: "infectionRate",
      label: "Infection rate β",
      kind: "number",
      defaultValue: 0.45,
      unit: "1/day",
      min: 0.01,
      max: 2,
      step: 0.01,
      description: "Effective contact rate per infected person per day.",
      required: true,
    },
    {
      key: "recoveryRate",
      label: "Recovery rate γ",
      kind: "number",
      defaultValue: 0.14,
      unit: "1/day",
      min: 0.01,
      max: 1,
      step: 0.01,
      description: "Fraction of infected people who recover each day.",
      required: true,
    },
    {
      key: "deathRate",
      label: "Death rate μ",
      kind: "number",
      defaultValue: 0.01,
      unit: "1/day",
      min: 0,
      max: 0.5,
      step: 0.001,
      description: "Fraction of infected people who die each day.",
      required: true,
    },
    {
      key: "time",
      label: "Time",
      kind: "number",
      defaultValue: 365,
      unit: "day",
      min: 10,
      max: 2000,
      step: 1,
      description: "Length of the outbreak run in days.",
      required: true,
    },
  ],
  outputs: [
    {key: "peakInfected", label: "Peak active cases", unit: "individuals", digits: 0},
    {key: "peakDay", label: "Peak day", unit: "day", digits: 1},
    {key: "totalDeaths", label: "Total deaths", unit: "individuals", digits: 0},
    {key: "finalLiving", label: "People alive at the end", unit: "individuals", digits: 0},
    {key: "attackRate", label: "Attack rate", unit: "%", digits: 1},
  ],
  visualization: {
    kind: "line",
    title: "People alive during the outbreak",
    xVariable: "time",
    yExpression: "living",
    from: 0,
    to: 365,
    points: 160,
    xLabel: "time (days)",
    yLabel: "people alive",
    xUnit: "day",
  },
  assumptions: [
    "The population is closed: no births, migration or vaccination.",
    "People mix evenly, so every person can meet every other person.",
    "Recovery and death rates stay constant for the whole run.",
    "Deaths come only from the infected group.",
  ],
  limitations: [
    "This is a teaching model, not a forecast for a real outbreak.",
    "Real outbreaks have age structure, contact networks, variants and immunity that wanes.",
    "The model does not include hospital capacity, tests or behaviour change.",
  ],
  provenance: [
    {
      source: "Kermack and McKendrick (1927), A contribution to the mathematical theory of epidemics",
      note: "The standard SIR compartment model, extended with a death flow.",
    },
  ],
  run: (inputs, context: RunContext) => {
    const population = Math.max(1, Number(inputs.population) || 8000000000);
    const initialCases = clamp(Number(inputs.initialCases) || 1000, 1, population);
    const beta = clamp(Number(inputs.infectionRate) || 0.45, 0.01, 2);
    const gamma = clamp(Number(inputs.recoveryRate) || 0.14, 0.01, 1);
    const mu = clamp(Number(inputs.deathRate) || 0.01, 0, 0.5);
    const time = clamp(Number(inputs.time) || 365, 10, 2000);

    let state: State = {
      s: Math.max(0, population - initialCases),
      i: initialCases,
      r: 0,
      d: 0,
    };
    const steps = clamp(Math.ceil(time / 0.5), 60, 1200);
    const dt = time / steps;
    let peakInfected = state.i;
    let peakDay = 0;
    const points: Array<{x: number; y: number}> = [{x: 0, y: state.s + state.i + state.r}];
    const keepEvery = Math.max(1, Math.floor(steps / 160));

    for (let index = 1; index <= steps; index += 1) {
      context.checkpoint(1);
      state = stepRk4(state, dt, beta, gamma, mu, population);
      const day = index * dt;
      if (state.i > peakInfected) {
        peakInfected = state.i;
        peakDay = day;
      }
      if (index % keepEvery === 0 || index === steps) {
        points.push({x: day, y: state.s + state.i + state.r});
      }
    }

    const living = state.s + state.i + state.r;
    const deaths = population - living;
    const attackRate = ((population - state.s) / population) * 100;
    const series: SimulationSeries = {
      xLabel: "time (days)",
      yLabel: "people alive",
      points,
    };
    const r0 = beta / (gamma + mu);

    return {
      values: {
        peakInfected: round(peakInfected, 0),
        peakDay: round(peakDay, 1),
        totalDeaths: round(deaths, 0),
        finalLiving: round(living, 0),
        attackRate: round(attackRate, 1),
      },
      series,
      headline: `Peak active cases: ${people(peakInfected)} on day ${round(peakDay, 0)}. Deaths: ${people(deaths)}.`,
      summary: `A closed population of ${people(population)} starts with ${people(initialCases)} cases. With R0 near ${round(r0, 2)}, active cases peak near day ${round(peakDay, 0)} and then fall. The living population ends at ${people(living)}, down by ${people(deaths)} deaths.`,
      observations: [
        {
          label: "Peak active cases",
          detail: `${people(peakInfected)} people were infected at the same time, near day ${round(peakDay, 0)}.`,
          kind: "value",
        },
        {
          label: "People alive at the end",
          detail: `${people(living)} people, down from ${people(population)}. ${people(deaths)} people died.`,
          kind: "value",
        },
        {
          label: "Attack rate",
          detail: `${round(attackRate, 1)}% of the population was infected at some point.`,
          kind: "value",
        },
        {
          label: "Model",
          detail: `${OUTBREAK_MODEL.equation} The living population falls as deaths accumulate. This is not exponential growth.`,
          kind: "value",
        },
      ],
      steps: steps + 1,
      iterations: steps,
    };
  },
};

/** A studio summary for the outbreak model. It is not one of the 2,800 corpus rows. */
export const OUTBREAK_SCENARIO: ScenarioSummary = {
  id: OUTBREAK_MODEL.id,
  title: OUTBREAK_MODEL.title,
  question:
    "How does a coronavirus outbreak move through a world population, and how many people die?",
  subject: "biology",
  subcategory: "epidemiology",
  modelId: OUTBREAK_MODEL.id,
  solverId: OUTBREAK_MODEL.solver,
  difficulty: "core",
  tags: [
    "coronavirus",
    "covid",
    "pandemic",
    "epidemic",
    "outbreak",
    "infection",
    "deaths",
    "population",
    "SIR",
  ],
  equation: OUTBREAK_MODEL.equation,
  visualization: "line",
};
