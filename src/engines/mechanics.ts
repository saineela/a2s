import type {SceneNode, SimulationResult, SimulationSpec} from "../protocol/types";
import {
  AMBER,
  BLUE,
  BRAND,
  GREEN,
  INK,
  LINE,
  RED,
  SOFT,
  baseResult,
  clamp,
  fmt,
  paramNumber,
  round,
  text,
} from "./shared";

/** Projectile motion on flat ground, with optional launch height. */
export function runProjectile(spec: SimulationSpec): SimulationResult {
  const angle = paramNumber(spec, "angle", 45);
  const speed = paramNumber(spec, "speed", 24);
  const gravity = paramNumber(spec, "gravity", 9.8);
  const height = Math.max(0, paramNumber(spec, "height", 0));
  const target = Math.max(0, paramNumber(spec, "target", 22));

  const radians = (angle * Math.PI) / 180;
  const vx = speed * Math.cos(radians);
  const vy = speed * Math.sin(radians);
  const flight = (vy + Math.sqrt(vy * vy + 2 * gravity * height)) / gravity;
  const range = vx * flight;
  const maxHeight = height + (vy * vy) / (2 * gravity);
  const impactSpeed = Math.hypot(vx, vy - gravity * flight);
  const hit = target > 0 && Math.abs(range - target) <= Math.max(0.5, target * 0.03);

  const box = {x: 40, y: 24, w: 258, h: 140};
  const xMax = Math.max(range, target, 1) * 1.08;
  const yMax = Math.max(maxHeight, 1) * 1.18;
  const px = (x: number) => box.x + (x / xMax) * box.w;
  const py = (y: number) => box.y + box.h - (y / yMax) * box.h;

  const path: Array<{x: number; y: number}> = [];
  for (let index = 0; index <= 48; index += 1) {
    const time = (flight * index) / 48;
    const x = vx * time;
    const y = height + vy * time - 0.5 * gravity * time * time;
    path.push({x: px(x), y: py(Math.max(0, y))});
  }

  const scene: SceneNode[] = [
    {type: "rect", x: 0, y: 0, w: 320, h: 200, fill: "#FFFFFF"},
    {type: "line", x1: 24, y1: py(0), x2: 310, y2: py(0), stroke: INK, width: 2},
    {type: "line", x1: box.x, y1: box.y, x2: box.x, y2: py(0), stroke: LINE, width: 1, dash: true},
    {type: "polyline", points: path, stroke: BRAND, width: 2},
    {type: "circle", cx: px(0), cy: py(height), r: 4, fill: BLUE},
    {type: "text", x: 28, y: 18, text: `${fmt(angle, 0)}° · ${fmt(speed, 0)} m/s`, size: 9, fill: SOFT},
  ];

  if (target > 0) {
    scene.push(
      {type: "line", x1: px(target), y1: py(0), x2: px(target), y2: py(0) - 18, stroke: AMBER, width: 2},
      {type: "circle", cx: px(target), cy: py(0) - 20, r: 3, fill: AMBER},
      text(px(target), py(0) + 12, `${fmt(target, 0)} m`, {size: 8, fill: SOFT, anchor: "middle"}),
    );
  }

  scene.push(
    {type: "circle", cx: px(range), cy: py(0), r: 3.5, fill: hit ? GREEN : RED},
    text(px(range), py(0) - 8, `${fmt(range)} m`, {
      size: 8,
      fill: hit ? GREEN : RED,
      anchor: "middle",
      weight: 700,
    }),
  );

  const goalTarget = spec.goal?.target ?? target;
  const goalMet = goalTarget > 0 ? Math.abs(range - goalTarget) <= Math.max(0.5, goalTarget * 0.03) : undefined;

  return baseResult({
    spec,
    headline: `The ball lands ${fmt(range)} m away`,
    summary: `At ${fmt(angle, 0)}° and ${fmt(speed, 0)} m/s, the ball is in the air for ${fmt(flight)} s and peaks at ${fmt(maxHeight)} m.`,
    values: {
      range: round(range),
      maxHeight: round(maxHeight),
      flightTime: round(flight),
      horizontalVelocity: round(vx),
      verticalVelocity: round(vy),
      impactSpeed: round(impactSpeed),
      target: round(target),
      hit,
    },
    observations: [
      {kind: "motion", label: "Parabolic path", detail: "The path is a parabola. Horizontal speed stays constant while vertical speed changes."},
      {
        kind: "value",
        label: hit ? "Target reached" : "Missed the target",
        detail: `Range ${fmt(range)} m against a target of ${fmt(target)} m.`,
      },
    ],
    series: {
      xLabel: "distance (m)",
      yLabel: "height (m)",
      points: path.map((point, index) => ({
        x: (range * index) / 48,
        y: Math.max(0, height + vy * ((flight * index) / 48) - 0.5 * gravity * ((flight * index) / 48) ** 2),
      })),
    },
    scene,
    explanation:
      "Horizontal velocity is constant because no horizontal force acts. Vertical velocity changes by g each second. The two motions share only the flight time.",
    misconceptions: [
      "A heavier ball does not land sooner in a vacuum; mass cancels in free fall.",
      "45° gives the longest range only on level ground and without air resistance.",
    ],
    goalMet,
  });
}

/** A beam with a weight on each side. Torque decides the tilt. */
export function runBalance(spec: SimulationSpec): SimulationResult {
  const gravity = paramNumber(spec, "gravity", 9.8);
  const leftMass = paramNumber(spec, "leftMass", 4);
  const rightMass = paramNumber(spec, "rightMass", 6);
  const leftDistance = paramNumber(spec, "leftDistance", 1);
  const rightDistance = paramNumber(spec, "rightDistance", 1);

  const leftTorque = leftMass * gravity * leftDistance;
  const rightTorque = rightMass * gravity * rightDistance;
  const net = rightTorque - leftTorque;
  const tolerance = Math.max(0.2, 0.01 * Math.max(leftTorque, rightTorque, 1));
  const balanced = Math.abs(net) <= tolerance;
  const tilt = balanced ? 0 : clamp(net / 60, -1, 1) * 12;
  const radians = (tilt * Math.PI) / 180;
  const pivot = {x: 160, y: 108};
  const half = 100;
  const leftEnd = {x: pivot.x - Math.cos(radians) * half, y: pivot.y - Math.sin(radians) * half};
  const rightEnd = {x: pivot.x + Math.cos(radians) * half, y: pivot.y + Math.sin(radians) * half};
  const leftPos = {
    x: pivot.x - Math.cos(radians) * (leftDistance / 2) * 90,
    y: pivot.y - Math.sin(radians) * (leftDistance / 2) * 90,
  };
  const rightPos = {
    x: pivot.x + Math.cos(radians) * (rightDistance / 2) * 90,
    y: pivot.y + Math.sin(radians) * (rightDistance / 2) * 90,
  };

  const scene: SceneNode[] = [
    {type: "rect", x: 0, y: 0, w: 320, h: 200, fill: "#FFFFFF"},
    {type: "line", x1: 30, y1: 170, x2: 290, y2: 170, stroke: LINE, width: 1},
    {type: "line", x1: pivot.x, y1: pivot.y, x2: pivot.x, y2: 170, stroke: INK, width: 3},
    {type: "polyline", points: [leftEnd, rightEnd], stroke: INK, width: 4},
    {type: "circle", cx: leftPos.x, cy: leftPos.y, r: 8 + leftMass * 0.5, fill: BLUE},
    {type: "circle", cx: rightPos.x, cy: rightPos.y, r: 8 + rightMass * 0.5, fill: AMBER},
    text(leftPos.x, leftPos.y - 18, `${fmt(leftMass, 1)} kg`, {size: 8, fill: BLUE, anchor: "middle", weight: 700}),
    text(rightPos.x, rightPos.y - 18, `${fmt(rightMass, 1)} kg`, {size: 8, fill: AMBER, anchor: "middle", weight: 700}),
    text(160, 186, `${fmt(leftDistance, 2)} m  ← pivot →  ${fmt(rightDistance, 2)} m`, {
      size: 8,
      fill: SOFT,
      anchor: "middle",
    }),
    text(160, 22, balanced ? "Balanced" : net > 0 ? "Right side is heavier" : "Left side is heavier", {
      size: 10,
      fill: balanced ? GREEN : RED,
      anchor: "middle",
      weight: 700,
    }),
  ];

  return baseResult({
    spec,
    headline: balanced ? "The beam balances" : `The beam tilts ${net > 0 ? "right" : "left"}`,
    summary: `Left torque ${fmt(leftTorque, 1)} N·m, right torque ${fmt(rightTorque, 1)} N·m. Net torque ${fmt(net, 1)} N·m.`,
    values: {
      leftTorque: round(leftTorque, 1),
      rightTorque: round(rightTorque, 1),
      netTorque: round(net, 1),
      totalWeightLeft: round(leftMass * gravity, 1),
      totalWeightRight: round(rightMass * gravity, 1),
      balanced,
    },
    observations: [
      {
        kind: "motion",
        label: balanced ? "No rotation" : "Rotation",
        detail: balanced
          ? "The torques are equal, so the beam does not turn."
          : `Total torque is ${fmt(Math.abs(net), 1)} N·m toward the ${net > 0 ? "right" : "left"}.`,
      },
      {kind: "value", label: "Torque", detail: "Torque = force × distance from the pivot. Weight is mass × g."},
    ],
    scene,
    explanation:
      "A beam balances when the total clockwise torque equals the total anticlockwise torque. Mass alone does not decide it; distance multiplies the effect.",
    misconceptions: [
      "Equal weights do not always balance: a lighter weight farther from the pivot can match a heavier one.",
      "The pivot does not remove the forces; it removes their turning effect when the torques cancel.",
    ],
    goalMet: balanced,
  });
}

/** Small-angle pendulum. Period depends on length and gravity only. */
export function runPendulum(spec: SimulationSpec): SimulationResult {
  const length = paramNumber(spec, "length", 1);
  const gravity = paramNumber(spec, "gravity", 9.8);
  const amplitude = paramNumber(spec, "amplitude", 20);

  const period = 2 * Math.PI * Math.sqrt(length / gravity);
  const frequency = 1 / period;
  const radians = (amplitude * Math.PI) / 180;
  const maxHeight = length * (1 - Math.cos(radians));
  const maxSpeed = Math.sqrt(2 * gravity * maxHeight);
  const energyPerKg = gravity * maxHeight;

  const pivot = {x: 160, y: 24};
  const rod = 70 + (clamp(length, 0, 5) / 5) * 62;
  const bob = {
    x: pivot.x + Math.sin(radians) * rod,
    y: pivot.y + Math.cos(radians) * rod,
  };
  const left = {
    x: pivot.x + Math.sin(radians) * rod,
    y: pivot.y + Math.cos(radians) * rod,
  };
  const right = {
    x: pivot.x - Math.sin(radians) * rod,
    y: pivot.y + Math.cos(radians) * rod,
  };
  const arc = `M ${left.x} ${left.y} A ${rod} ${rod} 0 0 1 ${right.x} ${right.y}`;

  const scene: SceneNode[] = [
    {type: "rect", x: 0, y: 0, w: 320, h: 200, fill: "#FFFFFF"},
    {type: "line", x1: 90, y1: pivot.y, x2: 230, y2: pivot.y, stroke: INK, width: 4},
    {type: "path", d: arc, stroke: LINE, width: 1, dash: true},
    {type: "line", x1: pivot.x, y1: pivot.y, x2: pivot.x, y2: pivot.y + rod, stroke: LINE, width: 1, dash: true},
    {type: "line", x1: pivot.x, y1: pivot.y, x2: bob.x, y2: bob.y, stroke: INK, width: 2},
    {type: "circle", cx: pivot.x, cy: pivot.y, r: 4, fill: INK},
    {type: "circle", cx: bob.x, cy: bob.y, r: 10, fill: AMBER},
    text(160, 188, `T = 2π√(L/g) = ${fmt(period)} s`, {size: 9, fill: SOFT, anchor: "middle"}),
  ];

  return baseResult({
    spec,
    headline: `One swing takes ${fmt(period)} s`,
    summary: `A ${fmt(length)} m pendulum has a period of ${fmt(period)} s and a frequency of ${fmt(frequency)} Hz.`,
    values: {
      period: round(period, 3),
      frequency: round(frequency, 3),
      maxSpeed: round(maxSpeed),
      maxHeight: round(maxHeight, 3),
      energyPerKilogram: round(energyPerKg, 3),
      amplitude,
      length,
    },
    observations: [
      {kind: "motion", label: "Periodic motion", detail: "The bob repeats the same path at a steady interval."},
      {kind: "value", label: "Period", detail: `Period ${fmt(period)} s, frequency ${fmt(frequency)} Hz.`},
    ],
    scene,
    explanation:
      "For small angles the restoring force is proportional to displacement, so the motion is simple harmonic. The period depends on length and gravity, not on mass.",
    misconceptions: [
      "A heavier bob does not swing more slowly; mass cancels.",
      "The small-angle formula is an approximation. Large amplitudes increase the period slightly.",
    ],
  });
}
