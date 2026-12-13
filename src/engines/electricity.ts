import type {SceneNode, SimulationResult, SimulationSpec} from "../protocol/types";
import {
  AMBER,
  BLUE,
  BRAND,
  INK,
  LINE,
  SOFT,
  baseResult,
  clamp,
  fmt,
  paramNumber,
  paramString,
  round,
  text,
} from "./shared";

/** Series or parallel resistors across a battery. */
export function runCircuit(spec: SimulationSpec): SimulationResult {
  const voltage = paramNumber(spec, "voltage", 9);
  const r1 = Math.max(0.01, paramNumber(spec, "r1", 10));
  const r2 = Math.max(0.01, paramNumber(spec, "r2", 10));
  const r3 = Math.max(0, paramNumber(spec, "r3", 0));
  const mode = paramString(spec, "mode", "series") === "parallel" ? "parallel" : "series";

  const resistances = [r1, r2, ...(r3 > 0 ? [r3] : [])];
  let equivalent: number;
  if (mode === "series") {
    equivalent = resistances.reduce((sum, value) => sum + value, 0);
  } else {
    equivalent = 1 / resistances.reduce((sum, value) => sum + 1 / value, 0);
  }
  const current = voltage / equivalent;
  const power = voltage * current;
  const drops = resistances.map((value) => (mode === "series" ? current * value : voltage));

  const scene: SceneNode[] = [
    {type: "rect", x: 0, y: 0, w: 320, h: 200, fill: "#FFFFFF"},
    {type: "text", x: 160, y: 18, text: `${mode === "series" ? "Series" : "Parallel"} circuit`, size: 10, fill: INK, anchor: "middle", weight: 700},
  ];

  if (mode === "series") {
    scene.push(
      {type: "line", x1: 50, y1: 52, x2: 270, y2: 52, stroke: INK, width: 2},
      {type: "line", x1: 50, y1: 142, x2: 270, y2: 142, stroke: INK, width: 2},
      {type: "line", x1: 50, y1: 52, x2: 50, y2: 142, stroke: INK, width: 2},
      {type: "line", x1: 270, y1: 52, x2: 270, y2: 142, stroke: INK, width: 2},
      {type: "rect", x: 36, y: 84, w: 12, h: 26, fill: AMBER, stroke: INK, rx: 2},
      text(28, 101, `${fmt(voltage, 0)} V`, {size: 8, fill: AMBER, anchor: "end", weight: 700}),
    );
    const positions = [90, 150, 210];
    resistances.forEach((value, index) => {
      const x = positions[index];
      scene.push(
        {type: "rect", x: x - 14, y: 44, w: 28, h: 16, fill: BLUE, stroke: INK, rx: 3},
        text(x, 36, `${fmt(value, 1)} Ω`, {size: 8, fill: BLUE, anchor: "middle", weight: 700}),
        text(x, 74, `${fmt(drops[index], 1)} V`, {size: 8, fill: SOFT, anchor: "middle"}),
      );
    });
  } else {
    scene.push(
      {type: "line", x1: 50, y1: 52, x2: 270, y2: 52, stroke: INK, width: 2},
      {type: "line", x1: 50, y1: 142, x2: 270, y2: 142, stroke: INK, width: 2},
      {type: "line", x1: 50, y1: 52, x2: 50, y2: 142, stroke: INK, width: 2},
      {type: "line", x1: 270, y1: 52, x2: 270, y2: 142, stroke: INK, width: 2},
      {type: "rect", x: 36, y: 84, w: 12, h: 26, fill: AMBER, stroke: INK, rx: 2},
    );
    resistances.forEach((value, index) => {
      const y = 68 + index * 34;
      scene.push(
        {type: "line", x1: 70, y1: y, x2: 250, y2: y, stroke: INK, width: 2},
        {type: "rect", x: 142, y: y - 8, w: 36, h: 16, fill: BLUE, stroke: INK, rx: 3},
        text(188, y + 3, `${fmt(value, 1)} Ω`, {size: 8, fill: BLUE, weight: 700}),
      );
    });
  }

  scene.push(
    text(160, 166, `I = ${fmt(current, 3)} A   ·   P = ${fmt(power, 1)} W`, {
      size: 9,
      fill: INK,
      anchor: "middle",
      weight: 700,
    }),
    text(160, 184, `Equivalent resistance ${fmt(equivalent, 2)} Ω`, {
      size: 8,
      fill: SOFT,
      anchor: "middle",
    }),
  );

  return baseResult({
    spec,
    headline: `${fmt(current, 2)} A flows through the circuit`,
    summary: `The equivalent resistance is ${fmt(equivalent)} Ω. At ${fmt(voltage, 1)} V the current is ${fmt(current)} A and the total power is ${fmt(power, 1)} W.`,
    values: {
      equivalentResistance: round(equivalent, 3),
      current: round(current, 4),
      power: round(power, 3),
      ...(mode === "parallel" ? {voltageAcrossEach: round(voltage, 2)} : {}),
      voltageDrop1: round(drops[0] ?? 0, 3),
      voltageDrop2: round(drops[1] ?? 0, 3),
      voltageDrop3: r3 > 0 ? round(drops[2] ?? 0, 3) : 0,
      mode,
    },
    observations: [
      {kind: "value", label: "Current", detail: `I = V / R = ${fmt(voltage)} / ${fmt(equivalent)} = ${fmt(current)} A.`},
      {kind: "value", label: "Power", detail: `P = V × I = ${fmt(power, 1)} W.`},
    ],
    scene,
    explanation:
      "In series, the same current passes through each resistor and the voltages add. In parallel, each branch sees the full voltage and the currents add.",
    misconceptions: [
      "Adding a resistor in parallel lowers the total resistance; adding one in series raises it.",
      "Current is not 'used up' by a resistor. It is the same on both sides of a series resistor.",
    ],
    safety: ["Use a low-voltage supply. Resistors can become hot when power is high."],
  });
}

/** Ideal gas law, with an isothermal pressure-volume curve. */
export function runGas(spec: SimulationSpec): SimulationResult {
  const moles = Math.max(0.001, paramNumber(spec, "moles", 1));
  const temperature = Math.max(1, paramNumber(spec, "temperature", 298));
  const volume = Math.max(0.01, paramNumber(spec, "volume", 22.4));
  const R = 0.082057;
  const pressure = (moles * R * temperature) / volume;
  const pressureKpa = pressure * 101.325;

  const points = Array.from({length: 40}, (_, index) => {
    const v = volume * (0.5 + index / 39);
    return {x: v, y: (moles * R * temperature) / v};
  });
  const box = {x: 96, y: 36, w: 128, h: 108};
  const fill = clamp((temperature - 100) / 900, 0, 1);
  const particles = Array.from({length: 18}, (_, index) => ({
    cx: box.x + 12 + ((index * 37) % (box.w - 24)),
    cy: box.y + 14 + ((index * 53) % (box.h - 28)),
  }));

  const scene: SceneNode[] = [
    {type: "rect", x: 0, y: 0, w: 320, h: 200, fill: "#FFFFFF"},
    {type: "rect", x: box.x, y: box.y, w: box.w, h: box.h, fill: "#F1F8FF", stroke: INK, rx: 6},
    {type: "rect", x: box.x + 18, y: box.y - 10, w: box.w - 36, h: 10, fill: LINE, stroke: INK, rx: 3},
    ...particles.map<SceneNode>((particle) => ({
      type: "circle",
      cx: particle.cx,
      cy: particle.cy,
      r: 2.5,
      fill: `rgba(47, 128, 201, ${0.45 + fill * 0.45})`,
    })),
    text(box.x + box.w / 2, box.y + box.h + 18, `${fmt(volume)} L at ${fmt(temperature, 0)} K`, {
      size: 8,
      fill: SOFT,
      anchor: "middle",
    }),
    text(28, 40, `${fmt(pressure)} atm`, {size: 12, fill: BRAND, weight: 800}),
    text(28, 54, `${fmt(pressureKpa, 0)} kPa`, {size: 8, fill: SOFT}),
  ];

  return baseResult({
    spec,
    headline: `The gas pressure is ${fmt(pressure)} atm`,
    summary: `${fmt(moles)} mol at ${fmt(temperature, 0)} K in ${fmt(volume)} L gives ${fmt(pressure)} atm (${fmt(pressureKpa, 0)} kPa).`,
    values: {
      pressure: round(pressure, 4),
      pressureKpa: round(pressureKpa, 1),
      moles: round(moles, 3),
      temperature: round(temperature, 1),
      volume: round(volume, 3),
      molarVolume: round(volume / moles, 3),
    },
    observations: [
      {kind: "value", label: "Pressure", detail: `P = nRT / V = ${fmt(pressure)} atm.`},
      {kind: "motion", label: "Collisions", detail: "Pressure comes from gas particles hitting the container walls."},
    ],
    series: {xLabel: "volume (L)", yLabel: "pressure (atm)", points},
    scene,
    explanation:
      "The ideal gas law combines Boyle's law (pressure and volume), Charles's law (volume and temperature) and Avogadro's law (volume and moles). R = 0.082057 L·atm/(mol·K).",
    misconceptions: [
      "Gas particles do not push each other apart because they 'want space'; pressure is collisions with the walls.",
      "At high pressure or low temperature, real gases deviate from the ideal model.",
    ],
    safety: ["Do not heat a sealed container. Pressure rises with temperature."],
  });
}

/** A travelling wave: speed, frequency and wavelength. */
export function runWaves(spec: SimulationSpec): SimulationResult {
  const frequency = Math.max(0.01, paramNumber(spec, "frequency", 2));
  const wavelength = Math.max(0.01, paramNumber(spec, "wavelength", 1.5));
  const amplitude = Math.max(0.01, paramNumber(spec, "amplitude", 1));
  const speed = frequency * wavelength;
  const period = 1 / frequency;

  const box = {x: 30, y: 28, w: 266, h: 120};
  const mid = box.y + box.h / 2;
  const cycles = 2.2;
  const points = Array.from({length: 120}, (_, index) => {
    const t = index / 119;
    const x = box.x + t * box.w;
    const y = mid - Math.sin(t * Math.PI * 2 * cycles) * (amplitude / 2) * 22;
    return {x, y};
  });
  const lambdaPx = box.w / cycles;
  const arrowY = box.y + box.h - 12;

  const scene: SceneNode[] = [
    {type: "rect", x: 0, y: 0, w: 320, h: 200, fill: "#FFFFFF"},
    {type: "line", x1: box.x, y1: mid, x2: box.x + box.w, y2: mid, stroke: LINE, width: 1, dash: true},
    {type: "polyline", points, stroke: BLUE, width: 2.5},
    {type: "line", x1: box.x, y1: arrowY, x2: box.x + lambdaPx, y2: arrowY, stroke: AMBER, width: 2},
    {type: "line", x1: box.x, y1: arrowY - 4, x2: box.x, y2: arrowY + 4, stroke: AMBER, width: 2},
    {type: "line", x1: box.x + lambdaPx, y1: arrowY - 4, x2: box.x + lambdaPx, y2: arrowY + 4, stroke: AMBER, width: 2},
    text(box.x + lambdaPx / 2, arrowY - 6, `λ = ${fmt(wavelength)} m`, {size: 8, fill: AMBER, anchor: "middle", weight: 700}),
    text(160, 182, `v = f λ = ${fmt(frequency)} × ${fmt(wavelength)} = ${fmt(speed)} m/s`, {
      size: 9,
      fill: INK,
      anchor: "middle",
      weight: 700,
    }),
  ];

  return baseResult({
    spec,
    headline: `The wave travels at ${fmt(speed)} m/s`,
    summary: `Frequency ${fmt(frequency)} Hz, wavelength ${fmt(wavelength)} m, period ${fmt(period, 3)} s.`,
    values: {
      speed: round(speed, 3),
      frequency: round(frequency, 3),
      wavelength: round(wavelength, 3),
      period: round(period, 4),
      amplitude: round(amplitude, 3),
    },
    observations: [
      {kind: "motion", label: "Travelling wave", detail: "The pattern moves, but the medium oscillates in place."},
      {kind: "value", label: "Wave speed", detail: `v = f × λ = ${fmt(speed)} m/s.`},
    ],
    scene,
    explanation:
      "Wave speed is set by the medium. Frequency is set by the source. Wavelength is what adjusts so that v = fλ holds.",
    misconceptions: [
      "A wave does not carry the medium along with it; it carries energy.",
      "Doubling the frequency halves the wavelength only when the speed stays the same.",
    ],
  });
}
