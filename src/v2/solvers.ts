/**
 * Solver registry and numerical methods.
 *
 * Each solver is a real implementation with declared capabilities, numerical
 * characteristics and limits. Models name a solver; the runtime refuses a model
 * and solver pair that the registry does not support.
 */

export type SolverFamily =
  | "analytical"
  | "numerical"
  | "differential"
  | "stochastic"
  | "discrete";

export type SolverDefinition = {
  id: string;
  family: SolverFamily;
  title: string;
  method: string;
  description: string;
  supports: string[];
  deterministic: boolean;
  converges: boolean;
  errorBehavior: string;
  limits: string[];
  deterministicOnly?: boolean;
};

export const SOLVERS: SolverDefinition[] = [
  {
    id: "analytical-expression",
    family: "analytical",
    title: "Closed-form expression",
    method: "Direct evaluation of a declared equation",
    description: "Evaluates the model equations once for the given inputs. Use it when a closed-form result exists.",
    supports: ["analytical", "explicit-equation", "algebraic-identity", "defined-constant"],
    deterministic: true,
    converges: false,
    errorBehavior: "A domain error, such as a square root of a negative number, stops the run and reports the failing equation.",
    limits: ["One evaluation per output.", "No iterations.", "Intermediate states are not defined."],
  },
  {
    id: "rk4",
    family: "differential",
    title: "Classical Runge-Kutta 4",
    method: "Fourth-order explicit Runge-Kutta",
    description: "Integrates an ordinary differential equation with a fixed step. Local error is O(h^5) and global error is O(h^4).",
    supports: ["ode", "coupled-ode", "initial-value-problem"],
    deterministic: true,
    converges: true,
    errorBehavior: "Large steps or stiff systems can be unstable. The runtime reports a non-finite state as an output error.",
    limits: ["Fixed step only.", "Not suitable for stiff systems without a very small step.", "Maximum steps come from the execution limits."],
  },
  {
    id: "euler",
    family: "differential",
    title: "Explicit Euler",
    method: "First-order forward Euler",
    description: "A simple first-order integrator. Use it for teaching how numerical error depends on step size.",
    supports: ["ode", "coupled-ode"],
    deterministic: true,
    converges: true,
    errorBehavior: "First-order global error O(h). It can drift or become unstable when the step is large.",
    limits: ["Teaching method only.", "Small step needed for accuracy."],
  },
  {
    id: "midpoint",
    family: "differential",
    title: "Midpoint method",
    method: "Second-order Runge-Kutta",
    description: "A second-order integrator that evaluates the derivative twice per step.",
    supports: ["ode", "coupled-ode"],
    deterministic: true,
    converges: true,
    errorBehavior: "Second-order global error O(h^2).",
    limits: ["Fixed step only."],
  },
  {
    id: "monte-carlo",
    family: "stochastic",
    title: "Monte Carlo",
    method: "Seeded random sampling",
    description: "Draws many independent samples, evaluates the trial rule and reports the mean, standard deviation and interval.",
    supports: ["stochastic", "sampling", "probability"],
    deterministic: false,
    converges: true,
    errorBehavior: "Sampling error falls as 1/sqrt(n). A fixed seed makes a run reproducible.",
    limits: ["Maximum trial count comes from the execution limits.", "Results are estimates, not exact values."],
  },
  {
    id: "bisection",
    family: "numerical",
    title: "Bisection root finding",
    method: "Repeated interval halving",
    description: "Finds a root of a continuous function when the interval changes sign.",
    supports: ["root-finding"],
    deterministic: true,
    converges: true,
    errorBehavior: "Converges linearly. It fails when the interval does not bracket a root.",
    limits: ["The root must lie inside the bracket.", "Maximum iterations come from the execution limits."],
  },
  {
    id: "newton",
    family: "numerical",
    title: "Newton-Raphson",
    method: "Derivative-based iteration",
    description: "Finds a root with x(n+1) = x(n) - f(x)/f'(x). Usually quadratic convergence near a simple root.",
    supports: ["root-finding", "optimisation"],
    deterministic: true,
    converges: true,
    errorBehavior: "Can diverge with a poor start or a near-zero derivative.",
    limits: ["Needs a differentiable function.", "Iteration cap applies."],
  },
  {
    id: "trapezoid",
    family: "numerical",
    title: "Trapezoid integration",
    method: "Composite trapezoidal rule",
    description: "Approximates a definite integral from function samples.",
    supports: ["quadrature"],
    deterministic: true,
    converges: true,
    errorBehavior: "Error is O(h^2) for a smooth function.",
    limits: ["Fixed sample count.", "Sharp features need many samples."],
  },
  {
    id: "simpson",
    family: "numerical",
    title: "Simpson integration",
    method: "Composite Simpson 1/3 rule",
    description: "Approximates a definite integral with parabolic panels. Needs an even number of panels.",
    supports: ["quadrature"],
    deterministic: true,
    converges: true,
    errorBehavior: "Error is O(h^4) for a smooth function.",
    limits: ["An odd panel count is reduced by one.", "Not suited to discontinuous functions."],
  },
  {
    id: "gaussian-elimination",
    family: "numerical",
    title: "Gaussian elimination",
    method: "Row reduction with partial pivoting",
    description: "Solves a dense linear system A x = b.",
    supports: ["linear-system", "matrix"],
    deterministic: true,
    converges: false,
    errorBehavior: "A singular matrix is reported as an error.",
    limits: ["Dense matrices only.", "Maximum size is 12 by 12."],
  },
  {
    id: "discrete-algorithm",
    family: "discrete",
    title: "Discrete algorithm",
    method: "Trusted registered algorithm",
    description: "Runs a registered algorithm that records its steps and computed result.",
    supports: ["algorithm", "graph", "scheduling", "stochastic-discrete"],
    deterministic: true,
    converges: false,
    errorBehavior: "Invalid input data stops the run with a structured input error.",
    limits: ["Only registered algorithms run.", "Input sizes are capped by the runtime."],
  },
];

const SOLVER_MAP = new Map(SOLVERS.map((solver) => [solver.id, solver]));

export function getSolver(id: string): SolverDefinition | undefined {
  return SOLVER_MAP.get(id);
}

export function solverSummary(): Array<Omit<SolverDefinition, "supports"> & {supports: string[]}> {
  return SOLVERS.map((solver) => ({...solver, supports: [...solver.supports]}));
}

// ---------------------------------------------------------------------------
// Implementations
// ---------------------------------------------------------------------------

export type Derivative = (state: Record<string, number>, time: number) => Record<string, number>;

function addScaled(state: Record<string, number>, derivative: Record<string, number>, scale: number): Record<string, number> {
  const next: Record<string, number> = {...state};
  for (const key of Object.keys(state)) next[key] = state[key] + (derivative[key] ?? 0) * scale;
  return next;
}

export function rk4Step(state: Record<string, number>, time: number, step: number, derivative: Derivative): Record<string, number> {
  const k1 = derivative(state, time);
  const k2 = derivative(addScaled(state, k1, step / 2), time + step / 2);
  const k3 = derivative(addScaled(state, k2, step / 2), time + step / 2);
  const k4 = derivative(addScaled(state, k3, step), time + step);
  const next: Record<string, number> = {};
  for (const key of Object.keys(state)) {
    next[key] = state[key] + (step / 6) * (k1[key] + 2 * k2[key] + 2 * k3[key] + k4[key]);
  }
  return next;
}

export function eulerStep(state: Record<string, number>, time: number, step: number, derivative: Derivative): Record<string, number> {
  return addScaled(state, derivative(state, time), step);
}

export function midpointStep(state: Record<string, number>, time: number, step: number, derivative: Derivative): Record<string, number> {
  const k1 = derivative(state, time);
  const k2 = derivative(addScaled(state, k1, step / 2), time + step / 2);
  return addScaled(state, k2, step);
}

export type IntegrationResult = {
  points: Array<{t: number; state: Record<string, number>}>;
  steps: number;
  method: string;
};

export function integrate(
  derivative: Derivative,
  initial: Record<string, number>,
  options: {from: number; to: number; step: number; method?: "rk4" | "euler" | "midpoint"; maxSteps?: number; cancel?: () => boolean},
): IntegrationResult {
  const method = options.method ?? "rk4";
  if (options.step <= 0) throw new Error("The step must be positive.");
  if (options.to < options.from) throw new Error("The end time must be after the start time.");
  const maxSteps = options.maxSteps ?? 100000;
  const stepFn = method === "euler" ? eulerStep : method === "midpoint" ? midpointStep : rk4Step;
  let state = {...initial};
  let time = options.from;
  const points: Array<{t: number; state: Record<string, number>}> = [{t: time, state: {...state}}];
  let steps = 0;
  while (time < options.to - options.step * 1e-9) {
    if (steps >= maxSteps) throw new Error(`Integration stopped at the ${maxSteps} step limit.`);
    if (options.cancel?.()) throw new Error("Integration cancelled.");
    const step = Math.min(options.step, options.to - time);
    state = stepFn(state, time, step, derivative);
    time += step;
    steps += 1;
    for (const [key, value] of Object.entries(state)) {
      if (!Number.isFinite(value)) throw new Error(`State ${key} became non-finite at t=${time}.`);
    }
    points.push({t: time, state: {...state}});
  }
  return {points, steps, method};
}

/** Deterministic pseudo-random generator. Small, stable and testable. */
export function mulberry32(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export type MonteCarloResult = {
  mean: number;
  standardDeviation: number;
  standardError: number;
  min: number;
  max: number;
  samples: number;
  seed: number;
  values: number[];
};

export function monteCarlo(
  trial: (random: () => number, index: number) => number,
  options: {samples: number; seed?: number},
): MonteCarloResult {
  const samples = Math.max(1, Math.min(1_000_000, Math.floor(options.samples)));
  const seed = (options.seed ?? 1) >>> 0;
  const random = mulberry32(seed);
  const values: number[] = [];
  let sum = 0;
  let min = Number.POSITIVE_INFINITY;
  let max = Number.NEGATIVE_INFINITY;
  for (let index = 0; index < samples; index += 1) {
    const value = trial(random, index);
    if (!Number.isFinite(value)) throw new Error(`Monte Carlo trial ${index} gave a non-finite value.`);
    values.push(value);
    sum += value;
    min = Math.min(min, value);
    max = Math.max(max, value);
  }
  const mean = sum / samples;
  const variance = values.reduce((total, value) => total + (value - mean) ** 2, 0) / Math.max(1, samples - 1);
  const standardDeviation = Math.sqrt(variance);
  return {
    mean,
    standardDeviation,
    standardError: standardDeviation / Math.sqrt(samples),
    min,
    max,
    samples,
    seed,
    values,
  };
}

export function bisect(
  fn: (x: number) => number,
  low: number,
  high: number,
  options: {tolerance?: number; maxIterations?: number} = {},
): {root: number; iterations: number; residual: number; converged: boolean} {
  const tolerance = options.tolerance ?? 1e-9;
  const maxIterations = options.maxIterations ?? 200;
  let a = low;
  let b = high;
  let fa = fn(a);
  let fb = fn(b);
  if (!Number.isFinite(fa) || !Number.isFinite(fb)) throw new Error("The function is not finite at the bracket ends.");
  if (fa === 0) return {root: a, iterations: 0, residual: 0, converged: true};
  if (fb === 0) return {root: b, iterations: 0, residual: 0, converged: true};
  if (fa * fb > 0) throw new Error("The interval does not bracket a root.");
  for (let iteration = 1; iteration <= maxIterations; iteration += 1) {
    const middle = (a + b) / 2;
    const fm = fn(middle);
    if (Math.abs(fm) <= tolerance || (b - a) / 2 <= tolerance) {
      return {root: middle, iterations: iteration, residual: fm, converged: true};
    }
    if (fa * fm < 0) {
      b = middle;
      fb = fm;
    } else {
      a = middle;
      fa = fm;
    }
  }
  return {root: (a + b) / 2, iterations: maxIterations, residual: fn((a + b) / 2), converged: false};
}

export function newton(
  fn: (x: number) => number,
  derivative: (x: number) => number,
  start: number,
  options: {tolerance?: number; maxIterations?: number} = {},
): {root: number; iterations: number; residual: number; converged: boolean} {
  const tolerance = options.tolerance ?? 1e-10;
  const maxIterations = options.maxIterations ?? 100;
  let x = start;
  for (let iteration = 1; iteration <= maxIterations; iteration += 1) {
    const fx = fn(x);
    const dfx = derivative(x);
    if (!Number.isFinite(fx) || !Number.isFinite(dfx)) throw new Error("The function or derivative is not finite.");
    if (Math.abs(fx) <= tolerance) return {root: x, iterations: iteration, residual: fx, converged: true};
    if (Math.abs(dfx) < 1e-14) throw new Error("The derivative is too close to zero.");
    x -= fx / dfx;
  }
  return {root: x, iterations: maxIterations, residual: fn(x), converged: false};
}

export function trapezoid(fn: (x: number) => number, from: number, to: number, panels = 100): number {
  const n = Math.max(1, Math.floor(panels));
  const h = (to - from) / n;
  let total = (fn(from) + fn(to)) / 2;
  for (let index = 1; index < n; index += 1) total += fn(from + index * h);
  return total * h;
}

export function simpson(fn: (x: number) => number, from: number, to: number, panels = 100): number {
  const n = Math.max(2, Math.floor(panels / 2) * 2);
  const h = (to - from) / n;
  let total = fn(from) + fn(to);
  for (let index = 1; index < n; index += 1) total += fn(from + index * h) * (index % 2 === 0 ? 2 : 4);
  return (total * h) / 3;
}

export function gaussianElimination(matrix: number[][], vector: number[]): number[] {
  const n = matrix.length;
  if (n === 0 || matrix.some((row) => row.length !== n) || vector.length !== n) {
    throw new Error("The matrix must be square and match the vector.");
  }
  if (n > 12) throw new Error("The matrix is larger than the 12 by 12 limit.");
  const a = matrix.map((row, index) => [...row, vector[index]]);
  for (let column = 0; column < n; column += 1) {
    let pivot = column;
    for (let row = column + 1; row < n; row += 1) {
      if (Math.abs(a[row][column]) > Math.abs(a[pivot][column])) pivot = row;
    }
    if (Math.abs(a[pivot][column]) < 1e-12) throw new Error("The matrix is singular.");
    [a[column], a[pivot]] = [a[pivot], a[column]];
    for (let row = column + 1; row < n; row += 1) {
      const factor = a[row][column] / a[column][column];
      for (let k = column; k <= n; k += 1) a[row][k] -= factor * a[column][k];
    }
  }
  const solution = new Array<number>(n).fill(0);
  for (let row = n - 1; row >= 0; row -= 1) {
    let sum = a[row][n];
    for (let column = row + 1; column < n; column += 1) sum -= a[row][column] * solution[column];
    solution[row] = sum / a[row][row];
  }
  return solution;
}

export function gradientDescent(
  gradient: (point: number[]) => number[],
  start: number[],
  options: {learningRate?: number; iterations?: number} = {},
): {point: number[]; value: number; iterations: number; trace: number[]} {
  const rate = options.learningRate ?? 0.1;
  const iterations = options.iterations ?? 100;
  let point = [...start];
  const trace: number[] = [];
  for (let iteration = 0; iteration < iterations; iteration += 1) {
    const grad = gradient(point);
    point = point.map((value, index) => value - rate * grad[index]);
    trace.push(Math.hypot(...grad));
  }
  const value = point.reduce((total, item) => total + item * item, 0);
  return {point, value, iterations, trace};
}
