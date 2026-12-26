import { FRAGMENT, VERTEX } from "./shader.ts";
import type { Frame } from "./shots.ts";

const UNIFORMS = [
  "uRes", "uTime", "uIntro", "uExposure", "uCam", "uLook", "uShift",
  "uZoom", "uFigure", "uStride", "uLight", "uGrade",
] as const;

export interface HallRenderer {
  resize(width: number, height: number): void;
  draw(frame: Frame, time: number, intro: number): void;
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

  const program = gl.createProgram();
  for (const [type, source] of [
    [gl.VERTEX_SHADER, VERTEX],
    [gl.FRAGMENT_SHADER, FRAGMENT],
  ] as const) {
    const shader = gl.createShader(type);
    if (!shader) return null;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
  }
  gl.linkProgram(program);

  const parallel = gl.getExtension("KHR_parallel_shader_compile");
  if (parallel) {
    while (!gl.isContextLost() && !gl.getProgramParameter(program, parallel.COMPLETION_STATUS_KHR))
      await new Promise((resolve) => setTimeout(resolve, 30));
  }
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;

  gl.useProgram(program);
  gl.bindVertexArray(gl.createVertexArray());
  const u = Object.fromEntries(
    UNIFORMS.map((name) => [name, gl.getUniformLocation(program, name)]),
  ) as Record<(typeof UNIFORMS)[number], WebGLUniformLocation | null>;

  return {
    resize(width, height) {
      canvas.width = width;
      canvas.height = height;
      gl.viewport(0, 0, width, height);
    },
    draw(f, time, intro) {
      // On narrow screens the subject moves back to the centre and up, clear of the text.
      const aspect = canvas.width / canvas.height;
      const wide = Math.min(Math.max((aspect - 0.7) / 0.7, 0), 1);
      gl.uniform2f(u.uRes, canvas.width, canvas.height);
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
    },
    dispose() {
      gl.deleteProgram(program);
    },
  };
}
