import { COMPOSITE, FRAGMENT, VERTEX } from "./shader.ts";
import type { Frame } from "./shots.ts";

const UNIFORMS = [
  "uRes", "uTime", "uIntro", "uExposure", "uCam", "uLook", "uShift",
  "uZoom", "uFigure", "uStride", "uLight", "uGrade",
] as const;

export interface CodeState {
  from: HTMLCanvasElement;
  to: HTMLCanvasElement;
  swap: number;
  scroll: number;
}

export interface HallRenderer {
  /** Canvas size in device pixels, and the hall's resolution as a fraction of it. */
  resize(width: number, height: number, sceneScale: number): void;
  draw(frame: Frame, time: number, intro: number, code: CodeState): void;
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

  const build = (fragment: string) => {
    const program = gl.createProgram();
    for (const [type, source] of [
      [gl.VERTEX_SHADER, VERTEX],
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
  const program = build(FRAGMENT);
  const composite = build(COMPOSITE);

  const parallel = gl.getExtension("KHR_parallel_shader_compile");
  if (parallel) {
    while (!gl.isContextLost() && !gl.getProgramParameter(program, parallel.COMPLETION_STATUS_KHR))
      await new Promise((resolve) => setTimeout(resolve, 30));
  }
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;
  if (!gl.getProgramParameter(composite, gl.LINK_STATUS)) return null;

  gl.bindVertexArray(gl.createVertexArray());
  const locate = <T extends string>(from: WebGLProgram, names: readonly T[]) =>
    Object.fromEntries(names.map((name) => [name, gl.getUniformLocation(from, name)])) as
      Record<T, WebGLUniformLocation | null>;
  const u = locate(program, UNIFORMS);
  const c = locate(composite, ["uRes", "uScene", "uFrom", "uTo", "uSwap", "uScroll", "uQuiet"]);

  const texture = (filter: number) => {
    const tex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, filter);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filter);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    return tex;
  };

  let width = 1;
  let height = 1;
  const scene = texture(gl.LINEAR);
  const target = gl.createFramebuffer();

  const pages = new Map<HTMLCanvasElement, WebGLTexture>();
  const bindPage = (unit: number, page: HTMLCanvasElement) => {
    gl.activeTexture(gl.TEXTURE0 + unit);
    const known = pages.get(page);
    if (known) return gl.bindTexture(gl.TEXTURE_2D, known);
    pages.set(page, texture(gl.NEAREST));
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, page);
  };

  return {
    resize(w, h, sceneScale) {
      if (canvas.width !== w) canvas.width = w;
      if (canvas.height !== h) canvas.height = h;
      width = Math.max(1, Math.round(w * sceneScale));
      height = Math.max(1, Math.round(h * sceneScale));
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, scene);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, width, height, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
      gl.bindFramebuffer(gl.FRAMEBUFFER, target);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, scene, 0);
    },
    draw(f, time, intro, code) {
      gl.useProgram(program);
      gl.bindFramebuffer(gl.FRAMEBUFFER, target);
      gl.viewport(0, 0, width, height);

      // On narrow screens the subject moves back to the centre and up, clear of the text.
      const aspect = width / height;
      const wide = Math.min(Math.max((aspect - 0.7) / 0.7, 0), 1);
      gl.uniform2f(u.uRes, width, height);
      gl.uniform1f(u.uTime, time);
      gl.uniform1f(u.uIntro, intro);
      gl.uniform1f(u.uExposure, f.exposure);
      gl.uniform3f(u.uCam, f.x, f.y, f.z);
      gl.uniform2f(u.uLook, f.yaw, f.pitch);
      gl.uniform2f(u.uShift, f.shiftX * wide, f.shiftY - f.lift * (1 - wide));
      gl.uniform1f(u.uZoom, f.zoom * (f.widen + (1 - f.widen) * wide));
      gl.uniform3f(u.uFigure, f.x * 0.3, 0, f.figure);
      gl.uniform1f(u.uStride, f.figure * 2.4);
      gl.uniform1f(u.uLight, f.light);
      gl.uniform3f(u.uGrade, f.r, f.g, f.b);
      gl.drawArrays(gl.TRIANGLES, 0, 3);

      gl.useProgram(composite);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, scene);
      bindPage(1, code.from);
      bindPage(2, code.to);
      gl.uniform2f(c.uRes, canvas.width, canvas.height);
      gl.uniform1i(c.uScene, 0);
      gl.uniform1i(c.uFrom, 1);
      gl.uniform1i(c.uTo, 2);
      gl.uniform1f(c.uSwap, code.swap);
      gl.uniform1f(c.uQuiet, f.quiet);
      gl.uniform1f(c.uScroll, Math.round(code.scroll));
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
    dispose() {
      for (const page of pages.values()) gl.deleteTexture(page);
      gl.deleteTexture(scene);
      gl.deleteFramebuffer(target);
      gl.deleteProgram(composite);
      gl.deleteProgram(program);
    },
  };
}
