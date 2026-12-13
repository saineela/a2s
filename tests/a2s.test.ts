import assert from "node:assert/strict";
import {
  A2SError,
  ENGINES,
  answerQuestion,
  buildSimulationPrompt,
  composeReactionSpec,
  detectSubject,
  findChemicalMentions,
  getEngine,
  knowledgeStats,
  listEngines,
  mixChemicals,
  normaliseSpec,
  parseSimulationResponse,
  runPreset,
  runSimulation,
  searchKnowledge,
  SIMULATION_PRESETS,
} from "../src/index";

let passed = 0;

function close(actual: unknown, expected: number, tolerance = 0.01): void {
  assert.equal(typeof actual, "number", `Expected a number, got ${typeof actual}.`);
  assert.ok(
    Math.abs((actual as number) - expected) <= tolerance,
    `Expected ${expected} ± ${tolerance}, got ${actual}.`,
  );
}

function test(name: string, run: () => void): void {
  run();
  passed += 1;
  console.log(`ok ${passed} - ${name}`);
}

test("the catalog has all twelve engines", () => {
  assert.equal(ENGINES.length, 12);
  assert.deepEqual(
    listEngines().map((engine) => engine.id),
    ["projectile", "balance", "pendulum", "circuit", "gas", "waves", "reaction", "solution", "population", "function", "sorting", "decay"],
  );
});

test("the knowledge base covers every subject", () => {
  const stats = knowledgeStats();
  assert.equal(stats.packs, 6);
  assert.equal(stats.topics, 65);
  assert.ok(stats.concepts > 120);
});

test("a projectile lands at the expected range", () => {
  const {spec, result} = runSimulation({
    engine: "projectile",
    params: {angle: 45, speed: 24, gravity: 9.8, height: 0, target: 22},
  });
  assert.equal(spec.engine, "projectile");
  close(result.values.range, 58.78, 0.05);
  close(result.values.maxHeight, 14.69, 0.05);
  assert.ok(result.scene.length > 5);
  assert.equal(result.values.hit, false);
});

test("a projectile can meet a goal", () => {
  const {result} = runSimulation({
    engine: "projectile",
    params: {angle: 45, speed: 24, target: 58.78},
    goal: {kind: "reach", prompt: "Hit the target", target: 58.78},
  });
  assert.equal(result.goal?.met, true);
});

test("a one metre pendulum has a two second period", () => {
  const {result} = runSimulation({engine: "pendulum", params: {length: 1, gravity: 9.8, amplitude: 20}});
  close(result.values.period, 2.007, 0.001);
  close(result.values.frequency, 0.4985, 0.001);
});

test("two 10 ohm resistors in series draw 0.45 A at 9 V", () => {
  const {result} = runSimulation({engine: "circuit", params: {voltage: 9, r1: 10, r2: 10, mode: "series"}});
  close(result.values.equivalentResistance, 20, 0.001);
  close(result.values.current, 0.45, 0.001);
  close(result.values.power, 4.05, 0.01);
});

test("parallel resistors have a lower equivalent resistance", () => {
  const {result} = runSimulation({engine: "circuit", params: {voltage: 9, r1: 10, r2: 10, mode: "parallel"}});
  close(result.values.equivalentResistance, 5, 0.001);
  close(result.values.current, 1.8, 0.001);
});

test("one mole of gas at 298 K in 22.4 L is about 1.09 atm", () => {
  const {result} = runSimulation({engine: "gas", params: {moles: 1, temperature: 298, volume: 22.4}});
  close(result.values.pressure, 1.092, 0.002);
});

test("a 2 Hz wave with a 1.5 m wavelength travels at 3 m/s", () => {
  const {result} = runSimulation({engine: "waves", params: {frequency: 2, wavelength: 1.5, amplitude: 1}});
  close(result.values.speed, 3, 0.001);
  close(result.values.period, 0.5, 0.001);
});

test("equal torques balance the beam", () => {
  const {result} = runSimulation({
    engine: "balance",
    params: {leftMass: 4, rightMass: 2, leftDistance: 1, rightDistance: 2, gravity: 9.8},
  });
  assert.equal(result.values.balanced, true);
  close(result.values.netTorque, 0, 0.001);
});

test("vinegar and baking soda release carbon dioxide", () => {
  const mix = mixChemicals({chemicalA: "vinegar", chemicalB: "baking soda"});
  assert.equal(mix.reaction?.id, "vinegar-baking_soda");
  assert.equal(mix.gas, "CO₂");
  assert.equal(mix.precipitate, undefined);
  assert.ok(mix.observations.some((observation) => observation.kind === "fizz"));
});

test("hydrochloric acid and sodium hydroxide give pH 7 at equality", () => {
  const mix = mixChemicals({chemicalA: "HCl", chemicalB: "NaOH", amountA: 0.01, amountB: 0.01, volume: 0.05});
  close(mix.ph, 7, 0.01);
  assert.equal(mix.reaction?.type, "neutralisation");
});

test("excess base gives a high pH", () => {
  const mix = mixChemicals({chemicalA: "HCl", chemicalB: "NaOH", amountA: 0.01, amountB: 0.04, volume: 0.05});
  close(mix.ph, 13.78, 0.02);
  assert.equal(mix.limiting?.chemical.id, "hcl");
  assert.equal(mix.excess?.chemical.id, "naoh");
});

test("copper sulfate and sodium hydroxide form a blue precipitate", () => {
  const mix = mixChemicals({chemicalA: "copper sulfate", chemicalB: "sodium hydroxide"});
  assert.equal(mix.reaction?.id, "cuso4-naoh");
  assert.equal(mix.precipitate, "Cu(OH)₂");
  assert.ok(mix.safety.length > 0);
});

test("an unknown chemical is rejected", () => {
  assert.throws(
    () => mixChemicals({chemicalA: "unobtainium", chemicalB: "water"}),
    (error: unknown) => error instanceof Error && /Unknown chemical/.test(error.message),
  );
});

test("an unknown engine is rejected", () => {
  assert.throws(
    () => getEngine("teleport"),
    (error: unknown) => error instanceof A2SError && error.code === "UNKNOWN_ENGINE",
  );
});

test("normalisation fills defaults and rejects unknown parameters", () => {
  const spec = normaliseSpec({engine: "waves"});
  assert.equal(spec.params.frequency, 2);
  assert.equal(spec.params.wavelength, 1.5);
  assert.equal(spec.subject, "physics");
  assert.throws(
    () => normaliseSpec({engine: "waves", params: {speed: 3}}),
    (error: unknown) => error instanceof A2SError && error.code === "INVALID_SPEC",
  );
  assert.throws(
    () => normaliseSpec({engine: "waves", subject: "astrology"}),
    (error: unknown) => error instanceof A2SError && error.code === "INVALID_SPEC",
  );
  assert.throws(
    () => normaliseSpec({engine: "waves", knowledge: ["fake-topic"]}),
    (error: unknown) => error instanceof A2SError && error.code === "INVALID_SPEC",
  );
});

test("a catalyst is not treated as a limiting reagent", () => {
  const mix = mixChemicals({chemicalA: "hydrogen peroxide", chemicalB: "potassium iodide"});
  assert.equal(mix.gas, "O₂");
  assert.equal(mix.limiting, undefined);
  assert.match(mix.summary, /not used up/);
});

test("out of range parameters are rejected", () => {
  assert.throws(
    () => normaliseSpec({engine: "projectile", params: {angle: 200}}),
    (error: unknown) => error instanceof A2SError && error.issues.some((issue) => issue.includes("at most 90")),
  );
});

test("the prompt contains the catalog and the question", () => {
  const prompt = buildSimulationPrompt({question: "What happens when I mix vinegar and baking soda?"});
  assert.ok(prompt.includes("reaction"));
  assert.ok(prompt.includes("vinegar"));
  assert.ok(prompt.includes("What happens when I mix vinegar and baking soda?"));
  assert.ok(prompt.includes("Return JSON only"));
});

test("a fenced agent response parses and runs", () => {
  const response = 'Here is the spec:\n```json\n{"engine":"waves","params":{"frequency":4,"wavelength":2}}\n```\nDone.';
  const spec = parseSimulationResponse(response);
  assert.equal(spec.engine, "waves");
  const result = getEngine(spec.engine).run(spec);
  close(result.values.speed, 8, 0.001);
});

test("a markdown reply with no JSON is rejected", () => {
  assert.throws(
    () => parseSimulationResponse("The answer is 42."),
    (error: unknown) => error instanceof A2SError && error.code === "PARSE_ERROR",
  );
});

test("the quadratic engine finds roots and a vertex", () => {
  const {result} = runSimulation({engine: "function", params: {a: 1, b: -2, c: -1, xMin: -5, xMax: 5}});
  assert.equal(result.values.roots, "-0.414, 2.414");
  close(result.values.vertexX, 1, 0.001);
  close(result.values.vertexY, -2, 0.001);
});

test("selection sort counts six inversions", () => {
  const {result} = runSimulation({engine: "sorting", params: {data: "5, 3, 8, 1, 4"}});
  assert.equal(result.values.inversions, 6);
  assert.equal(result.values.sorted, "1, 3, 4, 5, 8");
  assert.ok(result.scene.some((node) => node.type === "rect"));
});

test("decay leaves 2.5 g after two half-lives", () => {
  const {result} = runSimulation({
    engine: "decay",
    params: {initial: 10, halfLife: 5, time: 10, amountUnit: "g"},
  });
  close(result.values.remaining, 2.5, 0.001);
  close(result.values.fractionRemaining, 0.25, 0.001);
  assert.equal(result.headline, "2.5 g remains after 10 time units");
});

test("dilution follows C1V1 = C2V2", () => {
  const {result} = runSimulation({
    engine: "solution",
    params: {stockConcentration: 1, stockVolume: 25, addedVolume: 75, solute: "copper sulfate"},
  });
  close(result.values.finalConcentration, 0.25, 0.001);
  close(result.values.dilutionFactor, 4, 0.001);
});

test("logistic growth settles near the carrying capacity", () => {
  const {result} = runSimulation({
    engine: "population",
    params: {initial: 10, growthRate: 0.4, carryingCapacity: 500, time: 20},
  });
  assert.ok((result.values.final as number) > 490);
  assert.ok((result.values.final as number) <= 500);
});

test("the answer path composes a chemistry simulation from the question", () => {
  const answer = answerQuestion("What happens when I mix vinegar and baking soda?");
  assert.equal(answer.spec.engine, "reaction");
  assert.equal(answer.spec.params.chemicalA, "vinegar");
  assert.equal(answer.spec.params.chemicalB, "baking_soda");
  assert.equal(answer.result.values.gas, "CO₂");
  assert.ok(answer.result.observations.some((observation) => observation.kind === "fizz"));
});

test("the answer path reads amounts and volume", () => {
  const answer = answerQuestion("Mix 0.01 mol of HCl with 0.04 mol of NaOH in 0.05 L of water.");
  assert.equal(answer.spec.engine, "reaction");
  close(answer.spec.params.amountA, 0.01, 0.0001);
  close(answer.spec.params.amountB, 0.04, 0.0001);
  close(answer.result.values.pH, 13.78, 0.02);
});

test("the answer path reads a projectile question", () => {
  const answer = answerQuestion("A ball is launched at 45 degrees and 24 m/s toward a target 22 m away.");
  assert.equal(answer.spec.engine, "projectile");
  close(answer.spec.params.angle, 45, 0.01);
  close(answer.spec.params.speed, 24, 0.01);
  close(answer.spec.params.target, 22, 0.01);
});

test("the answer path reads a sorting question", () => {
  const answer = answerQuestion("Sort [5, 3, 8, 1, 4]");
  assert.equal(answer.spec.engine, "sorting");
  assert.equal(answer.result.values.inversions, 6);
});

test("the answer path reads a decay question", () => {
  const answer = answerQuestion("A 10 g sample has a half-life of 5 days. How much remains after 10 days?");
  assert.equal(answer.spec.engine, "decay");
  close(answer.spec.params.initial, 10, 0.01);
  close(answer.spec.params.halfLife, 5, 0.01);
  close(answer.spec.params.time, 10, 0.01);
  close(answer.result.values.remaining, 2.5, 0.01);
});

test("the answer path handles dilution", () => {
  const answer = answerQuestion("Dilute 25 mL of 1 M copper sulfate with 75 mL of water.");
  assert.equal(answer.spec.engine, "solution");
  close(answer.spec.params.stockConcentration, 1, 0.001);
  close(answer.spec.params.stockVolume, 25, 0.001);
  close(answer.spec.params.addedVolume, 75, 0.001);
  close(answer.result.values.finalConcentration, 0.25, 0.001);
});

test("the answer path reads a quadratic question", () => {
  const answer = answerQuestion("Find the roots of the quadratic x² - 2x - 1");
  assert.equal(answer.spec.engine, "function");
  assert.equal(answer.result.values.roots, "-0.414, 2.414");
});

test("subject detection and chemical mentions work", () => {
  assert.equal(detectSubject("Why does a pendulum swing?"), "physics");
  assert.equal(detectSubject("Mix an acid and a base"), "chemistry");
  const mentions = findChemicalMentions("Add copper sulfate to sodium hydroxide");
  assert.deepEqual(mentions.map((chemical) => chemical.id), ["cuso4", "naoh"]);
});

test("knowledge search finds the right topic", () => {
  const topics = searchKnowledge("half-life radioactive decay");
  assert.equal(topics[0]?.id, "phys-radioactivity");
  assert.ok(searchKnowledge("mole").some((topic) => topic.id === "chem-moles"));
});

test("a reaction spec can be composed on its own", () => {
  const spec = composeReactionSpec("Mix silver nitrate and sodium chloride");
  assert.ok(spec);
  assert.equal(spec?.engine, "reaction");
  assert.equal(spec?.params.chemicalA, "agno3");
  assert.equal(spec?.params.chemicalB, "nacl");
});

test("the preset library covers all twelve engines", () => {
  assert.equal(SIMULATION_PRESETS.length, 15);
  assert.equal(new Set(SIMULATION_PRESETS.map((preset) => preset.engine)).size, 12);
  assert.equal(new Set(SIMULATION_PRESETS.map((preset) => preset.subject)).size, 6);

  const expectedHeadlines: Record<string, string> = {
    "vinegar-baking-soda": "Baking soda and vinegar",
    "copper-hydroxide": "Blue copper hydroxide",
    "silver-chloride": "White silver chloride",
    "projectile-target": "The ball lands 58.78 m away",
    "balance-beam": "The beam balances",
    "pendulum-swing": "One swing takes 2.01 s",
    "series-circuit": "0.3 A flows through the circuit",
    "ideal-gas": "The gas pressure is 1.17 atm",
    "wave-speed": "The wave travels at 3 m/s",
    "population-growth": "The population settles near 793",
    "quadratic-parabola": "Roots at x = 0.27 and x = 3.73",
    "selection-sort": "7 inversions in the list",
    "half-life": "10 g remains after 18 days",
    "carbon-dating": "25% remains after 11460 years",
    "copper-sulfate-dilution": "The concentration falls to 0.4 M",
  };

  for (const preset of SIMULATION_PRESETS) {
    const outcome = runPreset(preset.id);
    assert.ok(outcome, `Missing preset result for ${preset.id}.`);
    assert.ok(outcome.result.scene.length > 0, `No scene for ${preset.id}.`);
    assert.equal(preset.spec.id, `preset-${preset.id}`);
    assert.equal(
      outcome.result.headline,
      expectedHeadlines[preset.id],
      `Unexpected headline for ${preset.id}.`,
    );
  }

  const halfLife = runPreset("half-life");
  assert.equal(halfLife?.result.values.amountUnit, "g");
  assert.equal(halfLife?.result.values.timeUnit, "days");

  const carbon = runPreset("carbon-dating");
  assert.equal(carbon?.result.values.amountUnit, "%");
  assert.equal(carbon?.result.values.timeUnit, "years");
});

console.log(`\n${passed} tests passed.`);
