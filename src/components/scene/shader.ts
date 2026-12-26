export const VERTEX = `#version 300 es
void main() {
  vec2 p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2);
  gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0);
}`;

/** Length of the hall in metres. The camera enters at z = 0 and leaves at z = HALL. */
export const HALL = 162;

/**
 * A slab in fog with a hall inside it, ray marched.
 * Light always comes from one vertical blade ahead of the camera (uLight).
 */
export const FRAGMENT = `#version 300 es
precision highp float;
out vec4 outColor;

uniform vec2 uRes;
uniform float uTime;
uniform float uIntro;     // 0 = lost in fog, 1 = revealed
uniform float uExposure;  // brightness of the interior
uniform vec3 uCam;
uniform vec2 uLook;       // yaw, pitch
uniform vec2 uShift;      // lens shift, keeps verticals straight
uniform float uZoom;
uniform vec3 uFigure;
uniform float uStride;
uniform float uLight;     // z of the light blade
uniform vec3 uGrade;

const float HALL = ${HALL}.0;
const float SLIT = 0.62;
const float CELL = 9.0;
const vec3 FOG_LOW = vec3(0.60, 0.645, 0.625);
const vec3 FOG_HIGH = vec3(0.335, 0.385, 0.385);
const vec3 TUNGSTEN = vec3(1.0, 0.70, 0.38);

float hash(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5453); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x),
             mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
}
float fbm(vec2 p) { return noise(p) * 0.55 + noise(p * 2.1 + 7.0) * 0.3 + noise(p * 4.3 + 3.0) * 0.15; }

float box(vec3 p, vec3 b) {
  vec3 q = abs(p) - b;
  return length(max(q, 0.0)) + min(max(q.x, max(q.y, q.z)), 0.0);
}
float capsule(vec3 p, vec3 a, vec3 b, float r) {
  vec3 pa = p - a, ba = b - a;
  return length(pa - ba * clamp(dot(pa, ba) / dot(ba, ba), 0.0, 1.0)) - r;
}

float figure(vec3 p) {
  p -= uFigure;
  float bound = length(p - vec3(0, 0.9, 0)) - 1.3;
  if (bound > 0.6) return bound;
  float s = sin(uStride) * 0.26;
  float d = capsule(p, vec3(0.09, 0.85, 0), vec3(0.10, 0.06, s), 0.075);
  d = min(d, capsule(p, vec3(-0.09, 0.85, 0), vec3(-0.10, 0.06, -s), 0.075));
  // long coat
  float h = clamp((p.y - 0.42) / 1.05, 0.0, 1.0);
  float coat = max(length(p.xz * vec2(1.0, 1.35)) - mix(0.27, 0.2, h), abs(p.y - 0.94) - 0.53);
  d = min(d, coat * 0.8);
  return min(d, length(p - vec3(0, 1.62, 0.02)) - 0.125);
}

// Racks, circular gates, database columns and leaning fins, by distance along the hall.
float cellAt(vec3 p, float id, float z) {
  if (id > 5.5 && id < 9.5) {
    float wall = box(vec3(p.x, p.y - 8.0, z), vec3(7.6, 9.0, 0.55));
    return max(wall, 5.3 - length(p.xy - vec2(0.0, 4.6)));
  }
  if (id > 11.5 && id < 14.5) {
    float ax = abs(p.x) - 6.4 + p.y * 0.3;
    return box(vec3(ax, p.y - 8.0, z), vec3(0.55, 9.0, 2.6)) * 0.94;
  }
  if (id > 9.5 && id < 11.5) {
    // Stacked discs, the oldest drawing of a database there is.
    float dz = abs(z) - 2.25;
    float groove = smoothstep(0.42, 0.5, abs(fract(p.y / 1.55) - 0.5));
    float disc = length(vec2(abs(p.x) - 5.5, dz)) - 1.55 + groove * 0.3;
    return min(disc * 0.8, box(vec3(p.x, p.y - 9.6, z), vec3(7.5, 1.3, 0.9)));
  }
  float pillar = box(vec3(abs(p.x) - 5.3, p.y - 8.0, z), vec3(0.75, 9.0, 1.7));
  float lintel = box(vec3(p.x, p.y - 14.6, z), vec3(7.5, 1.5, 1.2));
  float row = mod(p.z, 1.5) - 0.75;
  float racks = box(vec3(abs(p.x) - 6.8, p.y - 2.7, row), vec3(0.75, 2.7, 0.69));
  return min(min(pillar, lintel), racks);
}

float interior(vec3 p) {
  float id = clamp(round(p.z / CELL), 1.0, 17.0);
  float z = p.z - id * CELL;
  return cellAt(p, id, z);
}

// A cell only knows its own contents. Where neighbors differ, a ray may not step far past the border.
float maxStep(vec3 p) {
  if (abs(p.x) > 7.5 || p.z < 1.0 || p.z > HALL - 1.0) return 1e5;
  float id = clamp(round(p.z / CELL), 1.0, 17.0);
  if (id < 5.5 || id > 14.5) return 1e5;
  return CELL * 0.5 - abs(p.z - id * CELL) + (id > 13.5 ? 0.06 : 0.5);
}

float map(vec3 p) {
  float outer = box(p - vec3(0, 14, HALL * 0.5), vec3(9.5, 14, HALL * 0.5));
  float d = outer;
  if (outer < 2.0) {
    float inner = box(p - vec3(0, 7.8, HALL * 0.5), vec3(7.4, 8.8, HALL * 0.5 - 1.4));
    d = max(outer, -inner);
    d = max(d, -box(p - vec3(0, 10.0, 0), vec3(SLIT, 12.0, 4.0)));
    d = max(d, -box(p - vec3(0, 7.0, HALL), vec3(3.0, 9.0, 4.0)));
    if (p.z > 1.0 && p.z < HALL - 1.0) d = min(d, interior(p));
  }
  return min(d, figure(p));
}

float world(vec3 p) { return min(map(p), p.y); }

vec3 normalAt(vec3 p) {
  vec2 e = vec2(0.004, -0.004);
  return normalize(e.xyy * world(p + e.xyy) + e.yyx * world(p + e.yyx) +
                   e.yxy * world(p + e.yxy) + e.xxx * world(p + e.xxx));
}

// The ground is a plane, so it is intersected directly instead of marched.
float march(vec3 ro, vec3 rd, float far, int steps) {
  float t = 0.02;
  float ground = rd.y < 0.0 ? -ro.y / rd.y : 1e5;
  far = min(far, ground);
  for (int i = 0; i < steps; i++) {
    vec3 p = ro + rd * t;
    float d = map(p);
    if (d < 0.0004 * t + 0.001) return t;
    t += min(d * 0.96, maxStep(p));
    if (t > far) break;
  }
  return far;
}

float shadow(vec3 p, vec3 l, float dist) {
  float res = 1.0, t = 0.12;
  for (int i = 0; i < 18; i++) {
    float d = map(p + l * t);
    res = min(res, 9.0 * d / t);
    t += clamp(min(d, maxStep(p + l * t)), 0.12, 3.0);
    if (res < 0.01 || t > dist) break;
  }
  return clamp(res, 0.0, 1.0);
}

vec3 skyFog(vec3 rd) {
  float h = clamp(rd.y * 1.5 + 0.05, 0.0, 1.0);
  vec3 c = mix(FOG_LOW, FOG_HIGH, pow(h, 0.7));
  return c * (0.94 + 0.12 * fbm(rd.xy * 3.0 + vec2(uTime * 0.012, 0.0)));
}

// In-scattering from an infinite vertical line light, integrated along the ray.
float blade(vec3 ro, vec3 rd, float t) {
  vec2 o = ro.xz - vec2(0.0, uLight);
  float len = max(length(rd.xz), 1e-3);
  vec2 d = rd.xz / len;
  float b = -dot(o, d);
  float h = max(length(o + d * b), 0.09);
  float T = t * len;
  return (atan((T - b) / h) + atan(b / h)) / h;
}

// The face of a machine: cabinets of thin units, with vents, blank panels and status lights.
// Returns the light it gives off, and a multiplier for the surface.
vec4 machine(vec2 uv, float away) {
  const vec2 UNIT = vec2(1.5, 0.3);
  vec2 cell = floor(uv / UNIT);
  vec2 f = fract(uv / UNIT);
  float blur = away * 0.0016;
  float post = min(f.x, 1.0 - f.x) * UNIT.x;
  float gap = min(f.y, 1.0 - f.y) * UNIT.y;
  float far = smoothstep(0.015, 0.06, blur);

  // Metal rails between cabinets catch the light. Units sit darker behind them.
  float rail = 1.0 - smoothstep(0.045, 0.06 + blur, post);
  float shadow = smoothstep(0.05, 0.13 + blur, post);
  float line = mix(0.45, 1.0, smoothstep(0.004, 0.016 + blur, gap));
  float kind = hash(cell + 3.7);
  float unit = 0.42 + 0.2 * hash(cell + 7.9);
  if (kind > 0.5 && f.x > 0.1 && f.x < 0.62) {
    float slot = kind > 0.8 ? abs(fract(f.x * 34.0) - 0.5) : abs(fract(f.y * 4.0) - 0.5);
    unit *= mix(mix(0.45, 1.0, smoothstep(0.12, 0.3, slot)), 0.75, far);
  }
  float surface = mix(unit * line * mix(0.4, 1.0, shadow), 1.0, rail);

  // Up to four small lights per unit, some of them busy.
  vec2 led = vec2((f.x - 0.72) / 0.055, f.y);
  float index = floor(led.x);
  vec3 lamp = vec3(0.0);
  if (index >= 0.0 && index < 4.0) {
    float pick = hash(cell + vec2(index * 5.1, 11.3));
    float r = max(0.013, blur * 0.7);
    vec2 d = vec2((fract(led.x) - 0.5) * 0.055 * UNIT.x, (f.y - 0.5) * UNIT.y);
    float dot1 = 1.0 - smoothstep(r * 0.6, r * 1.3, length(d));
    float blink = step(0.3, fract(uTime * (0.3 + pick * 1.4) + pick * 9.0));
    float on = step(0.62, pick) * mix(1.0, blink, step(0.8, pick));
    lamp = (pick > 0.93 ? TUNGSTEN : vec3(0.62, 0.86, 0.9)) * dot1 * on;
  }
  return vec4(lamp, surface);
}

vec3 shade(vec3 p, vec3 rd, bool inside, bool cheap) {
  bool person = figure(p) < 0.03;
  vec3 n = normalAt(p);
  vec2 uv = abs(n.x) > 0.6 ? p.zy : abs(n.y) > 0.6 ? p.xz : p.xy;
  float grain = fbm(uv * vec2(0.9, 0.35)) * 0.6 + fbm(uv * 5.0) * 0.4;
  float seam = smoothstep(0.0, 0.03, abs(fract(uv.y / 2.4) - 0.5) * 2.4 - 0.02);
  float albedo = person ? 0.05 : (0.32 + 0.34 * grain) * mix(0.72, 1.0, seam);

  // Machine faces: the slab's front, the racks and the database columns.
  float away = distance(p, uCam);
  vec3 lamps = vec3(0.0);
  float metal = 0.0;
  if (!person && !cheap && abs(n.y) < 0.5) {
    bool wall = inside && abs(p.x) > 7.3;
    if (!wall) {
      float size = inside ? 1.0 : 2.1;
      float id = round(p.z / CELL);
      if (inside && id > 9.5 && id < 11.5) {
        // Database columns: smooth drums, lit in the gaps where one platter meets the next.
        float seam = abs(fract(p.y / 1.55) - 0.5);
        float ring = smoothstep(0.40 - away * 0.001, 0.45, seam) * step(abs(p.x), 7.2) * step(p.y, 8.2);
        lamps = mix(TUNGSTEN, uGrade * 5.0, 0.5) * ring * 0.42 * exp(-away * 0.03);
      } else {
        vec4 m = machine((abs(n.x) > 0.6 ? p.zy : p.xy) / size, away / size);
        albedo *= m.a * 1.25;
        metal = 1.0;
        lamps = m.rgb * (inside ? 0.9 : 1.2);
      }
    }
  }

  vec3 toLight = vec3(0.0, clamp(p.y, 0.5, 11.0), uLight) - p;
  float dist = length(toLight);
  vec3 l = toLight / dist;
  float ndl = max(dot(n, l), 0.0);
  float sh = cheap || ndl <= 0.0 ? 1.0 : shadow(p + n * 0.02, l, dist - 0.3);
  vec3 col = TUNGSTEN * albedo * ndl * sh * 34.0 / (6.0 + dist * dist * 0.06);

  if (inside) {
    col += uGrade * albedo * (0.5 + 0.5 * n.y) * 0.26;
    col += uGrade * albedo * max(-dot(n, rd), 0.0) * 0.16;
  } else {
    col *= 0.55;
    col += skyFog(vec3(0, 0.35, 0)) * albedo * 0.07 * (0.7 + 0.3 * n.y);
  }
  // Painted steel takes less of the warm light than concrete does.
  float grey = dot(col, vec3(0.3, 0.55, 0.15));
  col = mix(col, grey * vec3(0.88, 1.0, 1.06), metal * 0.55);
  return col + lamps;
}

vec3 applyFog(vec3 col, vec3 ro, vec3 rd, float t, bool reached) {
  bool camInside = ro.z > 0.0 && ro.z < HALL;
  float tEnter = rd.z > 0.0 ? -ro.z / rd.z : 1e5;
  float tExit = rd.z > 0.0 ? (HALL - ro.z) / rd.z : 1e5;

  if (camInside) {
    if (t > tExit) {
      float gone = 1.0 - exp(-(t - tExit) * 0.04);
      col = mix(col, skyFog(rd), reached ? gone : 1.0);
    }
    float ti = min(t, tExit);
    col = mix(uGrade * 0.10, col, exp(-ti * 0.021));
    vec3 tint = mix(TUNGSTEN, uGrade * 1.6, 0.22);
    float drift = 0.8 + 0.4 * fbm(rd.xy * 5.0 + vec2(uTime * 0.03, uTime * 0.02));
    col += tint * blade(ro, rd, ti) * 0.07 * drift;
    return col * uExposure;
  }

  if (ro.z <= 0.0) {
    vec3 door = ro + rd * tEnter;
    bool through = t > tEnter && abs(door.x) < SLIT + 0.05 && door.y < 22.0;
    if (through) {
      col = mix(vec3(0.9, 0.52, 0.24) * 0.6, col, exp(-(t - tEnter) * 0.05));
      col += TUNGSTEN * blade(ro, rd, t) * 0.16;
      t = tEnter;
    }
    float density = mix(0.09, 0.0042, uIntro);
    float ground = exp(-max((ro + rd * t).y, 0.0) * 0.16);
    float f = 1.0 - exp(-t * density * (1.0 + 1.9 * ground));
    if (!reached && !through) f = 1.0;
    col = mix(col, skyFog(rd), f);
    // warm air leaking out of the slit
    float leak = blade(ro + vec3(0, 0, 0), rd, min(t, tEnter + 2.0));
    return col + TUNGSTEN * leak * 0.012 * uIntro;
  }

  return mix(col, skyFog(rd), reached ? 1.0 - exp(-t * 0.022) : 1.0);
}

// Color, and the distance to what was hit.
vec4 trace(vec3 ro, vec3 rd) {
  float far = 120.0;
  float t = march(ro, rd, far, 96);
  bool reached = t < far - 0.001;
  vec3 p = ro + rd * t;
  bool inside = p.z > 0.0 && p.z < HALL && abs(p.x) < 9.0;
  vec3 col = vec3(0.0);
  if (reached) {
    col = shade(p, rd, inside, false);
    if (p.y < 0.02) {
      // thin film of water on the floor
      vec2 ripple = vec2(noise(p.xz * 2.2 + uTime * 0.12), noise(p.zx * 2.0 - uTime * 0.1)) - 0.5;
      vec3 n = normalize(vec3(ripple.x * 0.035, 1.0, ripple.y * 0.035));
      vec3 r = reflect(rd, n);
      vec3 q = p + vec3(0, 0.02, 0);
      float tr = march(q, r, 60.0, 34);
      bool hit = tr < 59.9;
      vec3 rp = q + r * tr;
      bool rin = rp.z > 0.0 && rp.z < HALL && abs(rp.x) < 9.0;
      vec3 rc = hit ? shade(rp, r, rin, true) : vec3(0.0);
      if (inside) rc = mix(uGrade * 0.1, rc, exp(-tr * 0.03)) + TUNGSTEN * blade(q, r, tr) * 0.05;
      else rc = mix(rc, skyFog(r), hit ? 1.0 - exp(-tr * 0.02) : 1.0);
      float puddle = smoothstep(0.3, 0.62, fbm(p.xz * 0.22));
      float fres = 0.10 + 0.9 * pow(1.0 - max(-rd.y, 0.0), 4.0);
      col = mix(col, rc, fres * mix(0.3, 0.9, puddle));
    }
  }
  return vec4(applyFog(col, ro, rd, t, reached), reached ? t : far);
}

void main() {
  vec2 uv = (gl_FragCoord.xy * 2.0 - uRes) / uRes.y;
  uv = uv + uShift;
  vec3 rd = normalize(vec3(uv, uZoom));
  float cy = cos(uLook.x), sy = sin(uLook.x), cp = cos(uLook.y), sp = sin(uLook.y);
  rd.yz = mat2(cp, -sp, sp, cp) * rd.yz;
  rd.xz = mat2(cy, -sy, sy, cy) * rd.xz;

  vec4 hit = trace(uCam, rd);
  vec3 col = hit.rgb;
  col = col * (1.0 + col * 0.12) / (1.0 + col * 0.62);
  col = pow(max(col, 0.0), vec3(1.0 / 2.2));
  outColor = vec4(col, hit.a / 120.0);
}`;
