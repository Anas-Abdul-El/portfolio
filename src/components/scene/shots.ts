import { HALL } from "./shader.ts";

type Pair = readonly [from: number, to: number];
export type Rgb = readonly [number, number, number];

/** One stretch of the camera move. Pairs run from the start of a section to its end. */
export interface Shot {
  z: Pair;
  x: Pair;
  y: number;
  yaw: number;
  pitch: number;
  /** Lens shift: frames the subject off-centre without tilting the verticals. */
  shift: Pair;
  zoom: number;
  exposure: number;
  figure: Pair;
  light: Pair;
  grade: Rgb;
  /** On narrow screens: how far the subject moves up, and how much wider the lens gets. */
  lift: number;
  /** 1 fades the code where the page text sits, 0 shows it everywhere. */
  quiet: number;
  widen: number;
}

const STONE: Rgb = [0.07, 0.1, 0.19];
const TEAL: Rgb = [0.03, 0.17, 0.22];
const CORAL: Rgb = [0.25, 0.08, 0.11];
const GREEN: Rgb = [0.08, 0.16, 0.08];
const VIOLET: Rgb = [0.12, 0.09, 0.29];

const inside = (from: number, to: number, grade: Rgb, rest: Partial<Shot> = {}): Shot => ({
  z: [from, to],
  x: [0, 0],
  y: 2,
  yaw: 0,
  pitch: 0,
  shift: [0, 0.35],
  zoom: 1.25,
  exposure: 1,
  figure: [from + 14, to + 14],
  light: [from + 36, to + 36],
  grade,
  lift: 0.32,
  quiet: 1,
  widen: 0.84,
  ...rest,
});

const READING = 0.42;

export const SHOTS = {
  hero: inside(-46, -40, STONE, {
    y: 2.2, shift: [-0.62, 0.3], zoom: 1.55, figure: [-19, -15], light: [7, 7], lift: 0.54, widen: 0.56,
  }),
  threshold: inside(-30, 4, STONE, { shift: [0, 0.35], zoom: 1.4, figure: [-8, 18], light: [8, 36], quiet: 0 }),
  approach: inside(8, 22, STONE, { exposure: 0.7, shift: [-0.72, 0.35] }),
  acadpath: inside(29, 35, TEAL, { x: [-2.6, -2.2], y: 1.2, yaw: 0.16, shift: [-0.42, 0.2], zoom: 1.2, lift: 0.5 }),
  acadpathBody: inside(38, 44, TEAL, { exposure: READING, shift: [-0.5, 0.35] }),
  v2: inside(46, 53, CORAL, { y: 3, shift: [-0.72, 0.1], zoom: 1.3, lift: 0.5 }),
  v2Body: inside(56, 70, CORAL, { y: 3, exposure: READING }),
  bookstore: inside(77, 82, GREEN, { x: [2.5, 2.2], y: 5.2, yaw: -0.2, pitch: -0.05, shift: [-0.45, -0.1], zoom: 1.2, lift: 0.3 }),
  bookstoreBody: inside(86, 94, GREEN, { exposure: READING }),
  vendor: inside(96, 102, VIOLET, { y: 1.6, shift: [-0.72, 0.25], zoom: 1.1, lift: 0.55 }),
  vendorBody: inside(106, 116, VIOLET, { exposure: READING }),
  stack: inside(120, 128, STONE, { exposure: 0.34, light: [160, 172], shift: [-0.95, 0.35] }),
  interests: inside(132, 142, STONE, { exposure: 0.62, light: [176, 182], shift: [-0.85, 0.35] }),
  exit: inside(146, HALL + 3, STONE, { figure: [160, 178], light: [190, 260], zoom: 1.3, quiet: 0 }),
  contact: inside(HALL + 6, HALL + 10, STONE, {
    shift: [-0.45, 0.3], zoom: 1.5, figure: [180, 188], light: [330, 330], lift: 0.98,
  }),
} satisfies Record<string, Shot>;

export type ShotName = keyof typeof SHOTS;

/** A shot sampled at one moment. */
export interface Frame {
  z: number; x: number; y: number; yaw: number; pitch: number;
  lift: number; quiet: number; widen: number; shiftX: number; shiftY: number; zoom: number; exposure: number;
  figure: number; light: number; r: number; g: number; b: number;
}

export function sample(shot: Shot, t: number): Frame {
  const at = ([a, b]: Pair) => a + (b - a) * t;
  return {
    z: at(shot.z), x: at(shot.x), y: shot.y, yaw: shot.yaw, pitch: shot.pitch,
    lift: shot.lift, quiet: shot.quiet, widen: shot.widen,
    shiftX: shot.shift[0], shiftY: shot.shift[1], zoom: shot.zoom, exposure: shot.exposure,
    figure: at(shot.figure), light: at(shot.light),
    r: shot.grade[0], g: shot.grade[1], b: shot.grade[2],
  };
}

export function mixFrames(a: Frame, b: Frame, t: number): Frame {
  const out = { ...a };
  for (const key of Object.keys(out) as (keyof Frame)[]) out[key] = a[key] + (b[key] - a[key]) * t;
  return out;
}
