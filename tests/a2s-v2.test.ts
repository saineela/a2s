import assert from "node:assert/strict";

import {
  A2S2Error,
  auditCorpus,
  checkExpression,
  clockScene,
  convert,
  corpusStats,
  ensureLibrary,
  executeSpec,
  getModel,
  getScenario,
  runScenario,
  specFromModel,
  validateSpec,
} from "../src/v2/index";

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

test("the v2 library has 2,800 scenarios and 66 packs", () => {
  const compiled = ensureLibrary();
  assert.equal(compiled.length, 2800);
  const stats = corpusStats();
  assert.equal(stats.total, 2800);
  assert.equal(stats.packs, 66);
  assert.deepEqual(stats.subjects, {
    physics: {total: 467, packs: 11},
    chemistry: {total: 467, packs: 11},
    biology: {total: 467, packs: 11},
    mathematics: {total: 467, packs: 11},
    "earth-space": {total: 466, packs: 11},
    computing: {total: 466, packs: 11},
  });
});

test("every pack has 42 or 43 examples and every subject has 11 packs", () => {
  const specs = ensureLibrary().map((item) => item.spec);
  const found = new Map<string, number>();
  for (const spec of specs) {
    const key = `${spec.subject}/${spec.subcategory}`;
    found.set(key, (found.get(key) ?? 0) + 1);
  }
  assert.equal(found.size, 66);
  for (const [key, count] of found) assert.ok(count === 42 || count === 43, `${key}: ${count}`);
  for (const subject of ["physics", "chemistry", "biology", "mathematics", "earth-space", "computing"]) {
    const packs = new Set(specs.filter((spec) => spec.subject === subject).map((spec) => spec.subcategory));
    assert.equal(packs.size, 11, subject);
  }
});

test("the corpus has 726 base examples and 2,074 calibrated variants", () => {
  const compiled = ensureLibrary();
  const bases = compiled.filter((item) => !item.spec.variantOf);
  const variants = compiled.filter((item) => item.spec.variantOf);
  assert.equal(bases.length, 726);
  assert.equal(variants.length, 2074);
  const ids = new Set(bases.map((item) => item.spec.id));
  for (const variant of variants) assert.ok(variant.spec.variantOf && ids.has(variant.spec.variantOf));
});

test("a calibrated variant runs with its own input value", () => {
  const variant = ensureLibrary().find(
    (item) => item.spec.variantOf === "physics.waves.pendulum-period",
  );
  assert.ok(variant);
  const outcome = runScenario(variant!.spec.id);
  assert.ok(outcome);
  const length = Number(outcome!.spec.inputs.length);
  const gravity = Number(outcome!.spec.inputs.gravity);
  close(outcome!.result.values.period, 2 * Math.PI * Math.sqrt(length / gravity), 0.01);
});

test("the full corpus audit passes with no errors or duplicate signatures", () => {
  const report = auditCorpus();
  assert.equal(report.ok, true);
  assert.equal(report.total, 2800);
  assert.deepEqual(report.errors, []);
  assert.deepEqual(report.duplicates, []);
  assert.deepEqual(report.warnings, []);
  assert.equal(report.checks.executionPassed, true);
  assert.equal(report.checks.outputsFinite, true);
  assert.equal(report.checks.visualizationPresent, true);
});

test("Rydberg wavelength matches the hydrogen Balmer line", () => {
  const outcome = runScenario("chemistry.atomic-structure.rydberg");
  assert.ok(outcome);
  close(outcome!.result.values.lambdaNm, 656.11, 0.2);
});

test("New York to London great-circle distance is about 5620 km", () => {
  const outcome = runScenario("earth-space.geodesy.haversine-distance");
  assert.ok(outcome);
  close(outcome!.result.values.distance, 5622, 40);
});

test("Diffie-Hellman example computes the shared secret", () => {
  const outcome = runScenario("computing.cryptography.diffie-hellman");
  assert.ok(outcome);
  assert.equal(outcome!.result.values.shared, 12);
});

test("algorithm count example returns the model result", () => {
  const outcome = runScenario("computing.algorithm-analysis.merge-sort-comparisons");
  assert.ok(outcome);
  assert.equal(outcome!.result.values.comparisons, 9217);
});

test("input overrides run through the same model", () => {
  const outcome = runScenario("physics.kinematics.projectile-range", {speed: 30});
  assert.ok(outcome);
  assert.ok(typeof outcome!.result.values.range === "number");
});

test("the runtime rejects an unknown model", () => {
  const spec = getScenario("chemistry.atomic-structure.rydberg");
  assert.ok(spec);
  const broken = {...spec!, model: {...spec!.model, id: "not.a.model"}};
  const report = validateSpec(broken);
  assert.equal(report.valid, false);
  assert.ok(report.errors.some((error) => error.code === "UNKNOWN_MODEL"));
});

test("a scenario runs with structured execution metadata", () => {
  const outcome = runScenario("mathematics.calculus.power-rule");
  assert.ok(outcome);
  assert.equal(outcome!.result.meta.status, "ok");
  assert.equal(outcome!.result.meta.validation, "passed");
  assert.equal(outcome!.result.version, "2.0");
  assert.ok(outcome!.result.scene.length > 0);
});

test("the expression parser accepts maths and rejects code", () => {
  assert.equal(checkExpression("sqrt(16)+2^3").ok, true);
  assert.equal(checkExpression("process.exit()").ok, false);
  assert.equal(checkExpression("1; 2").ok, false);
});

test("unit conversion is dimensional", () => {
  close(convert(1, "km", "m"), 1000, 0);
  close(convert(1, "h", "s"), 3600, 0.001);
  assert.throws(() => convert(1, "kg", "m"));
});

test("unknown inputs are rejected with a typed error", () => {
  assert.throws(
    () => runScenario("chemistry.atomic-structure.rydberg", {notAnInput: 4}),
    (error: unknown) => error instanceof A2S2Error && error.code === "INPUT_INVALID",
  );
});

test("negative physical inputs are rejected", () => {
  assert.throws(
    () => runScenario("physics.modern-physics.mass-energy", {mass: -1}),
    (error: unknown) => error instanceof A2S2Error,
  );
});

test("runScenario keeps the library spec", () => {
  const spec = getScenario("chemistry.atomic-structure.rydberg");
  assert.ok(spec);
  const outcome = runScenario(spec!.id, {n2: 4});
  assert.ok(outcome);
  assert.equal(outcome!.spec.equations.length, spec!.equations.length);
  assert.equal(outcome!.spec.solver.method, spec!.solver.method);
});

test("dynamic composition builds and runs a new spec", () => {
  const model = getModel("physics.kinematics.projectile-range");
  assert.ok(model);
  const spec = specFromModel(model!, {inputs: {speed: 30, angle: 60}});
  const result = executeSpec(spec);
  assert.equal(result.meta.status, "ok");
  assert.ok(typeof result.values.range === "number");
});

test("quantum numbers carry a positive minimum and no false unit", () => {
  const spec = getScenario("chemistry.atomic-structure.rydberg");
  assert.ok(spec);
  const n1 = spec!.inputDefinitions.find((definition) => definition.key === "n1");
  assert.ok(n1);
  assert.equal(n1!.unit, "");
  assert.equal(n1!.min, 1);
});

test("clock shapes draw a working face and pendulum", () => {
  const flat = clockScene({angle: 0, time: 0, maxAngle: 0.5});
  const tilted = clockScene({angle: 0.5, time: 0, maxAngle: 0.5});
  const allNodes = (scene: ReturnType<typeof clockScene>): ReturnType<typeof clockScene> =>
    scene.flatMap((node) => (node.type === "group" ? [node, ...allNodes(node.children)] : [node]));
  assert.ok(allNodes(flat).some((node) => node.type === "group" && node.id === "clock"));
  assert.ok(allNodes(flat).some((node) => node.type === "group" && node.id === "pendulum"));
  assert.ok(allNodes(flat).some((node) => node.type === "ellipse"));
  assert.ok(allNodes(flat).some((node) => node.type === "arc"));
  assert.ok(allNodes(flat).some((node) => node.type === "polygon"));

  const rodX = (scene: ReturnType<typeof clockScene>) => {
    const pendulum = scene.find((node) => node.type === "group" && node.id === "pendulum");
    if (!pendulum || pendulum.type !== "group") return null;
    const rod = pendulum.children.find((node) => node.type === "line");
    return rod && rod.type === "line" ? rod.x2 : null;
  };
  assert.equal(rodX(flat), 160);
  assert.ok((rodX(tilted) ?? 0) > 160);
  assert.notEqual(rodX(flat), rodX(tilted));

  const arcSpan = (scene: ReturnType<typeof clockScene>) => {
    const arc = allNodes(scene).find((node) => node.type === "arc");
    return arc && arc.type === "arc" ? arc.endAngle - arc.startAngle : null;
  };
  close(arcSpan(clockScene({angle: 0.01745, time: 0, maxAngle: 0.01745})) ?? 0, 0.0349, 0.001);
});

test("every subject has eleven subcategories", () => {
  const specs = ensureLibrary().map((item) => item.spec);
  for (const subject of ["physics", "chemistry", "biology", "mathematics", "earth-space", "computing"]) {
    const packs = new Set(specs.filter((spec) => spec.subject === subject).map((spec) => spec.subcategory));
    assert.equal(packs.size, 11, subject);
  }
});

console.log(`\n${passed} checks passed.`);
