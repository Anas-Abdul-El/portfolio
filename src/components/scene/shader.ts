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
const vec3 FOG_LOW = vec3(0.07, 0.135, 0.32);
const vec3 FOG_HIGH = vec3(0.014, 0.03, 0.095);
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

// Pillars, circular gates and leaning fins, by distance along the hall.
float interior(vec3 p) {
  float id = clamp(round(p.z / CELL), 1.0, 17.0);
  float z = p.z - id * CELL;
  if (id > 5.5 && id < 9.5) {
    float wall = box(vec3(p.x, p.y - 8.0, z), vec3(7.6, 9.0, 0.55));
    return max(wall, 5.3 - length(p.xy - vec2(0.0, 4.6)));
  }
  if (id > 11.5 && id < 14.5) {
    float ax = abs(p.x) - 6.4 + p.y * 0.3;
    return box(vec3(ax, p.y - 8.0, z), vec3(0.55, 9.0, 2.6)) * 0.94;
  }
  float pillar = box(vec3(abs(p.x) - 5.3, p.y - 8.0, z), vec3(0.75, 9.0, 1.7));
  float low = step(9.5, id) * step(id, 11.5) * 5.2;
  float lintel = box(vec3(p.x, p.y - 14.6 + low, z), vec3(7.5, 1.5, 1.2));
  return min(pillar, lintel);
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
    float d = map(ro + rd * t);
    if (d < 0.0004 * t + 0.001) return t;
    t += d * 0.96;
    if (t > far) break;
  }
  return far;
}

float shadow(vec3 p, vec3 l, float dist) {
  float res = 1.0, t = 0.12;
  for (int i = 0; i < 18; i++) {
    float d = map(p + l * t);
    res = min(res, 9.0 * d / t);
    t += clamp(d, 0.12, 3.0);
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

vec3 shade(vec3 p, vec3 rd, bool inside, bool cheap) {
  bool person = figure(p) < 0.03;
  vec3 n = normalAt(p);
  vec2 uv = abs(n.x) > 0.6 ? p.zy : abs(n.y) > 0.6 ? p.xz : p.xy;
  float grain = fbm(uv * vec2(0.9, 0.35)) * 0.6 + fbm(uv * 5.0) * 0.4;
  float seam = smoothstep(0.0, 0.03, abs(fract(uv.y / 2.4) - 0.5) * 2.4 - 0.02);
  float albedo = person ? 0.05 : (0.32 + 0.34 * grain) * mix(0.72, 1.0, seam);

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
  return col;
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

vec3 trace(vec3 ro, vec3 rd) {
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
  return applyFog(col, ro, rd, t, reached);
}

void main() {
  vec2 uv = (gl_FragCoord.xy * 2.0 - uRes) / uRes.y;
  uv = uv + uShift;
  vec3 rd = normalize(vec3(uv, uZoom));
  float cy = cos(uLook.x), sy = sin(uLook.x), cp = cos(uLook.y), sp = sin(uLook.y);
  rd.yz = mat2(cp, -sp, sp, cp) * rd.yz;
  rd.xz = mat2(cy, -sy, sy, cy) * rd.xz;

  vec3 col = trace(uCam, rd);
  col *= 1.25;
  col = col * (1.0 + col * 0.12) / (1.0 + col * 0.62);
  col = pow(max(col, 0.0), vec3(1.0 / 2.2));
  col += (hash(gl_FragCoord.xy + fract(uTime) * 61.0) - 0.5) * 0.022;
  outColor = vec4(col, 1.0);
}`;

/** Shows the hall through a page of code: text is bright where the scene is bright. */
export const COMPOSITE = `#version 300 es
precision highp float;
out vec4 outColor;
uniform vec2 uRes;
uniform sampler2D uScene;
uniform sampler2D uFrom;
uniform sampler2D uTo;
uniform float uSwap;      // 0 = all uFrom, 1 = all uTo
uniform float uScroll;    // device pixels
uniform float uQuiet;     // 1 = keep the code away from the page text

float hash(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5453); }

vec3 page(sampler2D code, vec2 px) {
  vec2 size = vec2(textureSize(code, 0));
  float column = floor(px.x / size.x);
  float y = px.y + uScroll + floor(column * size.y * 0.37);
  return texelFetch(code, ivec2(mod(vec2(px.x, y), size)), 0).rgb;
}

void main() {
  vec2 px = vec2(gl_FragCoord.x, uRes.y - gl_FragCoord.y);
  vec3 scene = texture(uScene, gl_FragCoord.xy / uRes).rgb;
  float light = dot(scene, vec3(0.35, 0.45, 0.2));

  // Files swap one character cell at a time.
  float cell = hash(floor(px / vec2(14.0, 28.0)));
  vec3 code = cell < uSwap ? page(uTo, px) : page(uFrom, px);
  float ink = max(code.r, max(code.g, code.b));

  // Page text sits on the left, or at the bottom on narrow screens.
  vec2 at = px / uRes;
  float clear = uRes.x > uRes.y ? smoothstep(0.48, 0.7, at.x) : 1.0 - smoothstep(0.36, 0.5, at.y);
  float strength = mix(1.0, 0.07 + 0.93 * clear, uQuiet);

  vec3 hue = scene / max(max(scene.r, max(scene.g, scene.b)), 0.04);
  vec3 text = mix(code, hue * ink, 0.35);
  float glow = light * light * 1.5 + light * 1.15;
  vec3 col = scene * (0.5 + 0.55 * light) + text * (0.03 + glow) * strength;
  outColor = vec4(col, 1.0);
}`;
