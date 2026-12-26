import { HALL } from "./shader.ts";
import { ZONES } from "./network.ts";

/** Draws each segment as a thin screen-facing strip, with the same camera as the hall. */
export const LINE_VERTEX = `#version 300 es
precision highp float;
layout(location = 0) in vec3 aFrom;
layout(location = 1) in vec3 aTo;
layout(location = 2) in vec3 aPath;   // distance along path, phase, order
layout(location = 3) in vec2 aKind;   // zone, style

uniform vec2 uRes;
uniform vec3 uCam;
uniform vec2 uLook;
uniform vec2 uShift;
uniform float uZoom;
uniform float uReveal[${ZONES.length}];

out vec3 vWorld;
out float vAlong;
out float vAcross;
out float vDepth;
out float vThin;
flat out float vPhase;
flat out int vStyle;
flat out int vZone;

vec3 toView(vec3 p) {
  p -= uCam;
  float cy = cos(uLook.x), sy = sin(uLook.x), cp = cos(uLook.y), sp = sin(uLook.y);
  p.xz = p.xz * mat2(cy, -sy, sy, cy);
  p.yz = p.yz * mat2(cp, -sp, sp, cp);
  return p;
}

vec2 project(vec3 v) { return (v.xy * uZoom / v.z - uShift) * uRes.y * 0.5; }

void main() {
  const float NEAR = 0.3;
  vStyle = int(aKind.y);
  vZone = int(aKind.x);
  vPhase = aPath.y;
  gl_Position = vec4(2.0, 2.0, 2.0, 1.0);

  // Each zone draws itself in, earlier parts first.
  float grown = clamp(uReveal[vZone] * 1.6 - aPath.z * 0.6, 0.0, 1.0);
  if (grown <= 0.0) return;
  vec3 end = mix(aFrom, aTo, vStyle == 1 ? 1.0 : grown);

  vec3 a = toView(aFrom), b = toView(end);
  if (a.z < NEAR && b.z < NEAR) return;
  float ta = 0.0, tb = 1.0;
  if (a.z < NEAR) ta = (NEAR - a.z) / (b.z - a.z);
  if (b.z < NEAR) tb = (NEAR - a.z) / (b.z - a.z);
  vec3 va = mix(a, b, ta), vb = mix(a, b, tb);

  float side = float(gl_VertexID & 1) * 2.0 - 1.0;
  float t = float(gl_VertexID >> 1);
  vec3 v = mix(va, vb, t);
  vec2 sa = project(va), sb = project(vb);

  float scale = uZoom * uRes.y * 0.5 / v.z;
  float unit = max(uRes.y / 900.0, 1.0);
  vec2 screen;
  if (vStyle == 1) {
    float r = clamp(0.06 * scale * grown, 1.5 * unit, 5.0 * unit) * 3.0;
    screen = project(v) + vec2(side, t * 2.0 - 1.0) * r;
    vAlong = t * 2.0 - 1.0;
    vThin = 1.0;
  } else {
    vec2 dir = sb - sa;
    dir = length(dir) > 0.01 ? normalize(dir) : vec2(1, 0);
    float world = (vStyle == 2 ? 0.012 : 0.02) * scale;
    float core = clamp(world, 0.55 * unit, 1.5 * unit);
    vThin = clamp(world / core, 0.3, 1.0);
    // Room around the line for the glow of a passing packet.
    float r = core * 5.0;
    screen = mix(sa, sb, t) + vec2(-dir.y, dir.x) * side * r;
    vAlong = aPath.x + distance(aFrom, end) * mix(ta, tb, t);
  }
  vAcross = side;
  vDepth = v.z;
  vWorld = mix(aFrom, end, mix(ta, tb, t));
  gl_Position = vec4(screen / (uRes * 0.5), 0.0, 1.0);
}`;

export const LINE_FRAGMENT = `#version 300 es
precision highp float;
in vec3 vWorld;
in float vAlong;
in float vAcross;
in float vDepth;
in float vThin;
flat in float vPhase;
flat in int vStyle;
flat in int vZone;
out vec4 outColor;

uniform vec2 uRes;
uniform sampler2D uScene;   // alpha holds distance
uniform vec3 uCam;
uniform vec3 uGrade;
uniform float uTime;
uniform float uIntro;
uniform float uExposure;
uniform float uFlow;        // a burst of traffic when a chapter opens

const vec3 AMBER = vec3(1.0, 0.76, 0.42);
const vec3 INK = vec3(0.10, 0.135, 0.145);

void main() {
  float distanceTo = distance(vWorld, uCam);
  float wall = texture(uScene, gl_FragCoord.xy / uRes).a * 120.0;
  float hidden = smoothstep(-0.9, -0.25, wall - distanceTo - distanceTo * 0.012);
  if (wall > 118.0) hidden = 1.0;

  bool outside = vWorld.z < 0.3 || abs(vWorld.x) > 8.6 || vWorld.z > ${HALL}.0;
  bool seenFromInside = uCam.z > 0.0 && uCam.z < ${HALL}.0;
  float fog = exp(-distanceTo * (vWorld.z > ${HALL}.0 ? 0.0085 : outside ? 0.0135 : 0.024));
  float light = seenFromInside ? uExposure : 1.0;

  float core, packet = 0.0;
  if (vStyle == 1) {
    float d = length(vec2(vAlong, vAcross)) * 3.0;
    core = 1.0 - smoothstep(0.8, 1.15, d);
    float beat = 0.55 + 0.45 * sin(uTime * 1.7 + vPhase * 40.0);
    packet = exp(-d * 1.7) * 0.5 * beat + core * 0.4 * beat;
  } else {
    float d = abs(vAcross) * 5.0;
    core = (1.0 - smoothstep(0.7, 1.3, d)) * vThin;
    if (vStyle == 0) {
      // Packets: a bright head with a short tail, a few metres apart.
      float gap = 13.0 + vPhase * 9.0;
      float s = fract((vAlong - uTime * (2.2 + vPhase * 2.2)) / gap + vPhase) * gap;
      float tail = smoothstep(gap - 2.6 - uFlow * 4.0, gap, s);
      float head = smoothstep(gap - 0.28, gap - 0.05, s);
      packet = tail * tail * core * 0.9 + head * exp(-d * 0.75) * 0.9;
    }
  }

  // Lines right in front of the camera would read as smears.
  float near = smoothstep(1.2, 4.0, vDepth);
  float strength = near * fog * hidden * light * uIntro;
  float rest = vStyle == 2 ? 0.34 : 0.44;
  vec3 pale = mix(vec3(0.62, 0.68, 0.7), uGrade * 3.2, 0.5);
  // Dark lines on pale fog, light lines in the dark.
  vec4 line = outside
    ? vec4(INK, 1.0) * core * rest * 1.35
    : vec4(pale * core * rest, 0.0);
  vec4 glow = vec4(AMBER * packet, outside ? packet * 0.75 : 0.0) * (1.0 + uFlow * 0.5);
  outColor = (line + glow) * strength;
}`;

export const COPY = `#version 300 es
precision highp float;
uniform vec2 uRes;
uniform sampler2D uScene;
out vec4 outColor;
uniform float uTime;

// Film grain, added at full resolution. It also hides banding in the fog.
float noise(vec2 p) {
  vec3 q = fract(vec3(p.xyx) * 0.1031);
  q += dot(q, q.yzx + 33.33);
  return fract((q.x + q.y) * q.z);
}

void main() {
  vec3 col = texture(uScene, gl_FragCoord.xy / uRes).rgb;
  float grain = noise(gl_FragCoord.xy + floor(fract(uTime) * 24.0) * 37.0) - 0.5;
  outColor = vec4(col + grain * 0.022, 1.0);
}`;
