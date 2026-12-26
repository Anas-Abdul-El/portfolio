import { HALL } from "./shader.ts";

/**
 * The connections running through the hall, as line segments in world space (metres).
 * Edges are routed at right angles, the way system diagrams are drawn.
 */
type Vec = readonly [x: number, y: number, z: number];

/** Groups of segments that assemble together when their part of the page is reached. */
export const ZONES = ["outside", "hall", "browser", "gates", "tree", "split", "beyond"] as const;
export type Zone = (typeof ZONES)[number];

/** Floats per segment: a, b, distance along its path, phase, order, zone, style. */
export const STRIDE = 11;
const STYLE = { edge: 0, node: 1, quiet: 2 } as const;

function seeded(seed: number) {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return s / 2147483647;
  };
}

export function buildNetwork(): Float32Array {
  const out: number[] = [];
  const rand = seeded(20251);
  const between = (a: number, b: number) => a + (b - a) * rand();

  /** A connected path. `order` (0 to 1) decides when it draws itself in. */
  const path = (zone: Zone, points: Vec[], order = 0, style: keyof typeof STYLE = "edge") => {
    const phase = rand();
    let along = 0;
    for (let i = 1; i < points.length; i++) {
      const [a, b] = [points[i - 1]!, points[i]!];
      const length = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
      out.push(...a, ...b, along, phase, order, ZONES.indexOf(zone), STYLE[style]);
      along += length;
    }
  };

  const node = (zone: Zone, at: Vec, order = 0) => path(zone, [at, at], order, "node");

  const box = (zone: Zone, [x, y, z]: Vec, [w, h, d]: Vec, order = 0) => {
    const corner = (i: number): Vec => [
      x + (i & 1 ? w : -w) / 2, y + (i & 2 ? h : -h) / 2, z + (i & 4 ? d : -d) / 2,
    ];
    for (let i = 0; i < 8; i++)
      for (const bit of [1, 2, 4]) if (!(i & bit)) path(zone, [corner(i), corner(i | bit)], order, "quiet");
    node(zone, [x, y, z], order);
  };

  // Outside: services standing in the fog, wired to the slab and along the water to its door.
  const services: Vec[] = [
    [14, 21, -4], [20, 13, 3], [15.5, 7, -7], [25, 24, 8], [27, 6, -2],
    [-14, 24, 4], [-21, 18, 9], [-30, 26, 16], [-15, 14, 12], [-40, 21, 20],
  ];
  services.forEach(([x, y, z], i) => {
    const order = i / services.length;
    const size = between(1.1, 2.3);
    const side = Math.sign(x);
    box("outside", [x, y, z], [size, size, size], order);
    path("outside", [[x, y, z], [x, y, 1], [side * 9.5, y, 1]], order);
    if (Math.abs(x) < 28) path("outside", [[x, y - size / 2, z], [x, 0.02, z]], order, "quiet");
    const next = services[i + 1];
    if (next && Math.sign(next[0]) === side)
      path("outside", [[x, y, z], [x, next[1], z], [next[0], next[1], z], next], order);
  });
  for (const [x, z] of [[-24, -26], [-13, -20], [-5, -31], [6, -29], [13, -17], [24, -11], [34, -22]] as const) {
    const lane = x * 0.018;
    path("outside", [[x, 0.03, z], [x, 0.03, -7 - Math.abs(x) * 0.12], [lane, 0.03, -7 - Math.abs(x) * 0.12], [lane, 0.03, 4]], 0.3);
    node("outside", [x, 0.03, z], 0.3);
  }

  // Inside: cable runs under the ceiling and along the floor, dropping into the racks.
  for (const x of [-4.1, -3.7, -3.3, 3.3, 3.7, 4.1]) {
    const y = between(11.6, 12.6);
    const points: Vec[] = [[x, y, 2]];
    for (let z = 11; z < 50; z += 9) {
      const step = between(-0.3, 0.3);
      points.push([x, y, z], [x, y + step, z], [x, y, z + 2]);
    }
    path("hall", points);
    path("hall", [[x, y, 117], [x, y, HALL - 2]]);
  }
  for (const side of [-1, 1]) {
    path("hall", [[side * 2.9, 0.03, 2], [side * 2.9, 0.03, HALL + 30]]);
    path("hall", [[side * 3.15, 0.03, 2], [side * 3.15, 0.03, HALL + 24]]);
    for (const id of [1, 2, 3, 4, 5, 15, 16, 17]) {
      const z = id * 9 - 1.9;
      path("hall", [[side * 3.7, 12, z], [side * 5.2, 12, z], [side * 5.2, 0.1, z]]);
      path("hall", [[side * 3.15, 0.03, z], [side * 4.5, 0.03, z], [side * 4.5, 4.5, z]]);
      node("hall", [side * 4.5, 4.5, z]);
    }
  }

  // AcadPath: a browser inside a browser, one frame streaming into the next.
  const windows: { at: Vec; w: number; h: number }[] = [
    { at: [0.4, 5.1, 43], w: 6.4, h: 5.2 },
    { at: [0.4, 4.9, 46], w: 4.6, h: 3.7 },
    { at: [0.4, 4.7, 49], w: 3, h: 2.4 },
  ];
  windows.forEach(({ at: [x, y, z], w, h }, i) => {
    const [l, r, b, t] = [x - w / 2, x + w / 2, y - h / 2, y + h / 2];
    const order = i * 0.3;
    path("browser", [[l, b, z], [r, b, z], [r, t, z], [l, t, z], [l, b, z]], order);
    path("browser", [[l, t - h * 0.13, z], [r, t - h * 0.13, z]], order, "quiet");
    for (let d = 0; d < 3; d++) node("browser", [l + w * (0.05 + d * 0.045), t - h * 0.065, z], order);
    const inner = windows[i + 1];
    if (inner)
      for (const sx of [-1, 1])
        for (const sy of [-1, 1])
          path("browser", [
            [x + (sx * w) / 2, y + (sy * h) / 2, z],
            [inner.at[0] + (sx * inner.w) / 2, inner.at[1] + (sy * inner.h) / 2, inner.at[2]],
          ], order + 0.2);
  });

  // AcadPath v2: requests reach a series of gates. Some are let through, some end there.
  for (let gate = 0; gate < 4; gate++) {
    const z = 54 + gate * 9 - 0.62;
    const ring: Vec[] = [];
    for (let i = 0; i <= 56; i++) {
      const a = (i / 56) * Math.PI * 2;
      ring.push([Math.sin(a) * 5.42, 4.6 + Math.cos(a) * 5.42, z]);
    }
    path("gates", ring, gate * 0.2);
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2 + 0.26;
      const at = (r: number): Vec => [Math.sin(a) * r, 4.6 + Math.cos(a) * r, z];
      path("gates", [at(5.42), at(6)], gate * 0.2, "quiet");
    }
  }
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2 + 0.2;
    const [x, y] = [Math.sin(a) * 4.5, 4.7 + Math.cos(a) * 4.1];
    const stop = i % 3 === 1 ? 54 + (i % 4) * 9 - 0.7 : 85;
    path("gates", [[x, y, 47], [x, y, stop]], 0.1);
    if (stop !== 85) node("gates", [x, y, stop], 0.5);
  }

  // Bookstore: a B-tree hanging between the database columns.
  const z = 95;
  const root: Vec = [0, 7, z];
  box("tree", root, [1.5, 0.55, 0.5]);
  for (const bx of [-2.6, 0, 2.6]) {
    const branch: Vec = [bx, 5.2, z];
    path("tree", [[bx * 0.2, 6.72, z], [bx * 0.2, 6.1, z], [bx, 6.1, z], [bx, 5.45, z]], 0.25);
    box("tree", branch, [1.2, 0.5, 0.5], 0.35);
    for (const lx of [-0.82, 0, 0.82]) {
      const leaf: Vec = [bx + lx, 3.5, z];
      path("tree", [[bx + lx * 0.45, 4.95, z], [bx + lx * 0.45, 4.35, z], [leaf[0], 4.35, z], [leaf[0], 3.72, z]], 0.5);
      box("tree", leaf, [0.62, 0.42, 0.5], 0.6);
    }
  }
  path("tree", [[-3.73, 3.29, z], [-3.73, 2.9, z], [3.73, 2.9, z], [3.73, 3.29, z]], 0.8);
  path("tree", [[0, 7.28, z], [0, 7.6, z], [0, 7.6, 84]], 0);

  // Multi-Vendor: one order becomes several.
  const fork = 110;
  box("split", [0, 5.6, fork], [1.5, 1.5, 1.5]);
  path("split", [[0, 5.6, 98], [0, 5.6, fork]]);
  [-2.7, 0, 2.7].forEach((x, i) => {
    const y = [4.2, 7.6, 4.2][i]!;
    path("split", [[0, 5.6, fork], [0, 5.6, fork + 3], [x, 5.6, fork + 3], [x, y, fork + 3], [x, y, fork + 9]], 0.3);
    box("split", [x, y, fork + 9.5], [1.1, 1.1, 1.1], 0.7);
    path("split", [[x, y, fork + 10], [x, y, fork + 34]], 0.8);
  });

  // Beyond: the way out leads to everything else that is connected.
  for (let i = 0; i < 26; i++) {
    const x = between(-46, 58);
    const depth = between(HALL + 40, HALL + 105);
    const height = between(1.5, 15);
    const size = between(1.2, 3);
    const order = (depth - HALL - 40) / 65;
    box("beyond", [x, height, depth], [size, size, size], order);
    path("beyond", [[x, height - size / 2, depth], [x, 0.02, depth], [Math.sign(x || 1) * 3, 0.02, depth]], order);
  }
  for (const side of [-1, 1]) path("beyond", [[side * 3, 0.03, HALL + 20], [side * 3, 0.03, HALL + 110]]);

  return new Float32Array(out);
}
