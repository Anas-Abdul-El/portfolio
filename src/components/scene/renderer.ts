import { COPY, LINE_FRAGMENT, LINE_VERTEX } from "./network-shader.ts";
import { buildNetwork, STRIDE, ZONES, type Zone } from "./network.ts";
import { FRAGMENT, VERTEX } from "./shader.ts";
import type { Frame } from "./shots.ts";

const UNIFORMS = [
  "uRes", "uTime", "uIntro", "uExposure", "uCam", "uLook", "uShift",
  "uZoom", "uFigure", "uStride", "uLight", "uGrade",
] as const;

const LINE_UNIFORMS = [
  "uRes", "uTime", "uIntro", "uExposure", "uCam", "uLook", "uShift", "uZoom", "uGrade", "uFlow", "uScene", "uReveal",
] as const;

/** How far each part of the network has assembled (0 to 1), and the current burst of traffic. */
export type NetworkState = Record<Zone | "flow", number>;

export interface HallRenderer {
  /** Canvas size in device pixels, and the hall's resolution as a fraction of it. */
  resize(width: number, height: number, sceneScale: number): void;
  draw(frame: Frame, time: number, intro: number, network: NetworkState): void;
  dispose(): void;
}

/** Compiles the shader without blocking the main thread. Resolves to null if it can't run. */
export async function createRenderer(canvas: HTMLCanvasElement): Promise<HallRenderer | null> {
  const gl = canvas.getContext("webgl2", {
    alpha: false,
    antialias: false,
    depth: false,
    powerPreference: "high-performance",
  });
  if (!gl) return null;

  const build = (vertex: string, fragment: string) => {
    const program = gl.createProgram();
    for (const [type, source] of [
      [gl.VERTEX_SHADER, vertex],
      [gl.FRAGMENT_SHADER, fragment],
    ] as const) {
      const shader = gl.createShader(type)!;
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      gl.attachShader(program, shader);
    }
    gl.linkProgram(program);
    return program;
  };
  const hall = build(VERTEX, FRAGMENT);
  const copy = build(VERTEX, COPY);
  const lines = build(LINE_VERTEX, LINE_FRAGMENT);
  const programs = [hall, copy, lines];

  const parallel = gl.getExtension("KHR_parallel_shader_compile");
  if (parallel) {
    while (!gl.isContextLost() && !gl.getProgramParameter(hall, parallel.COMPLETION_STATUS_KHR))
      await new Promise((resolve) => setTimeout(resolve, 30));
  }
  if (programs.some((p) => !gl.getProgramParameter(p, gl.LINK_STATUS))) return null;

  const locate = <T extends string>(program: WebGLProgram, names: readonly T[]) =>
    Object.fromEntries(names.map((name) => [name, gl.getUniformLocation(program, name)])) as
      Record<T, WebGLUniformLocation | null>;
  const u = locate(hall, UNIFORMS);
  const c = locate(copy, ["uRes", "uScene", "uTime"]);
  const l = locate(lines, LINE_UNIFORMS);

  // The hall is drawn here first. Alpha carries distance, so lines can pass behind walls.
  const precise = gl.getExtension("EXT_color_buffer_float") ?? gl.getExtension("EXT_color_buffer_half_float");
  const scene = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, scene);
  for (const [key, value] of [
    [gl.TEXTURE_MIN_FILTER, gl.LINEAR],
    [gl.TEXTURE_MAG_FILTER, gl.LINEAR],
    [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE],
    [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE],
  ] as const) gl.texParameteri(gl.TEXTURE_2D, key, value);
  const target = gl.createFramebuffer();
  let width = 1;
  let height = 1;

  const empty = gl.createVertexArray();
  const segments = gl.createVertexArray();
  const network = buildNetwork();
  const buffer = gl.createBuffer();
  gl.bindVertexArray(segments);
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(gl.ARRAY_BUFFER, network, gl.STATIC_DRAW);
  [3, 3, 3, 2].reduce((offset, size, location) => {
    gl.enableVertexAttribArray(location);
    gl.vertexAttribPointer(location, size, gl.FLOAT, false, STRIDE * 4, offset * 4);
    gl.vertexAttribDivisor(location, 1);
    return offset + size;
  }, 0);
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

  return {
    resize(w, h, sceneScale) {
      canvas.width = w;
      canvas.height = h;
      width = Math.max(1, Math.round(w * sceneScale));
      height = Math.max(1, Math.round(h * sceneScale));
      gl.bindTexture(gl.TEXTURE_2D, scene);
      if (precise) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, width, height, 0, gl.RGBA, gl.HALF_FLOAT, null);
      else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, width, height, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
      gl.bindFramebuffer(gl.FRAMEBUFFER, target);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, scene, 0);
    },
    draw(f, time, intro, state) {
      // On narrow screens the subject moves back to the centre and up, clear of the text.
      const aspect = width / height;
      const wide = Math.min(Math.max((aspect - 0.7) / 0.7, 0), 1);
      const shift = [f.shiftX * wide, f.shiftY - f.lift * (1 - wide)] as const;
      const zoom = f.zoom * (f.widen + (1 - f.widen) * wide);

      gl.bindFramebuffer(gl.FRAMEBUFFER, target);
      gl.viewport(0, 0, width, height);
      gl.useProgram(hall);
      gl.bindVertexArray(empty);
      gl.uniform2f(u.uRes, width, height);
      gl.uniform1f(u.uTime, time);
      gl.uniform1f(u.uIntro, intro);
      gl.uniform1f(u.uExposure, f.exposure);
      gl.uniform3f(u.uCam, f.x, f.y, f.z);
      gl.uniform2f(u.uLook, f.yaw, f.pitch);
      gl.uniform2f(u.uShift, ...shift);
      gl.uniform1f(u.uZoom, zoom);
      gl.uniform3f(u.uFigure, 0, 0, f.figure);
      gl.uniform1f(u.uStride, f.figure * 2.4);
      gl.uniform1f(u.uLight, f.light);
      gl.uniform3f(u.uGrade, f.r, f.g, f.b);
      gl.drawArrays(gl.TRIANGLES, 0, 3);

      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.bindTexture(gl.TEXTURE_2D, scene);
      gl.useProgram(copy);
      gl.uniform2f(c.uRes, canvas.width, canvas.height);
      gl.uniform1f(c.uTime, time);
      gl.drawArrays(gl.TRIANGLES, 0, 3);

      gl.useProgram(lines);
      gl.bindVertexArray(segments);
      gl.uniform2f(l.uRes, canvas.width, canvas.height);
      gl.uniform1f(l.uTime, time);
      gl.uniform1f(l.uIntro, intro);
      gl.uniform1f(l.uExposure, f.exposure);
      gl.uniform3f(l.uCam, f.x, f.y, f.z);
      gl.uniform2f(l.uLook, f.yaw, f.pitch);
      gl.uniform2f(l.uShift, ...shift);
      gl.uniform1f(l.uZoom, zoom);
      gl.uniform3f(l.uGrade, f.r, f.g, f.b);
      gl.uniform1f(l.uFlow, state.flow);
      gl.uniform1fv(l.uReveal, ZONES.map((zone) => state[zone]));
      gl.enable(gl.BLEND);
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, network.length / STRIDE);
      gl.disable(gl.BLEND);
    },
    dispose() {
      gl.deleteTexture(scene);
      gl.deleteFramebuffer(target);
      gl.deleteBuffer(buffer);
      programs.forEach((program) => gl.deleteProgram(program));
    },
  };
}
