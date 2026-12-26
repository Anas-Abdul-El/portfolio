import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import type { Zone } from "./network.ts";
import { createRenderer, type HallRenderer, type NetworkState } from "./renderer.ts";
import { mixFrames, sample, SHOTS, type Frame, type ShotName } from "./shots.ts";
import styles from "./Scene.module.css";

interface Key {
  at: number;
  name: ShotName;
  frame: Frame;
}

const INTRO_MS = 2800;

/** Which parts of the network assemble when a shot begins. */
const ASSEMBLE: Partial<Record<ShotName, Zone[]>> = {
  hero: ["outside"],
  threshold: ["outside", "hall"],
  approach: ["hall"],
  acadpath: ["hall", "browser"],
  v2: ["gates"],
  bookstore: ["tree"],
  vendor: ["split"],
  stack: ["hall"],
  exit: ["hall", "beyond"],
  contact: ["beyond"],
};
const assembled: NetworkState = {
  outside: 1, hall: 1, browser: 1, gates: 1, tree: 1, split: 1, beyond: 1, flow: 0,
};
const easeOut = (t: number) => 1 - (1 - t) ** 3;

/** Turns every [data-shot] section into camera keys, in document pixels. */
function readKeys(): Key[] {
  const half = window.innerHeight / 2;
  return [...document.querySelectorAll<HTMLElement>("[data-shot]")].flatMap((el) => {
    const name = el.dataset.shot as ShotName;
    const { top, height } = el.getBoundingClientRect();
    const start = top + window.scrollY;
    const inset = Math.min(half, height / 2);
    return [
      { at: start + inset, name, frame: sample(SHOTS[name], 0) },
      { at: start + height - inset, name, frame: sample(SHOTS[name], 1) },
    ];
  });
}

function locate(keys: Key[], center: number): { frame: Frame; name: ShotName } {
  const next = keys.findIndex((k) => k.at > center);
  if (next === 0) return keys[0]!;
  if (next === -1) return keys.at(-1)!;
  const a = keys[next - 1]!;
  const b = keys[next]!;
  const t = (center - a.at) / (b.at - a.at);
  return { frame: mixFrames(a.frame, b.frame, t), name: t < 0.5 ? a.name : b.name };
}

/**
 * The hall behind the page. Scrolling moves the camera; the page itself scrolls natively.
 * Falls back to still frames of the same scene when WebGL2 is missing or too slow.
 */
export function Scene() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [still, setStill] = useState<ShotName | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current!;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    const small = window.matchMedia("(max-width: 700px)").matches;

    let renderer: HallRenderer | null = null;
    let useStills = false;
    let disposed = false;
    let keys = readKeys();
    let current: Frame | null = null;
    let shot: ShotName | null = null;
    let raf = 0;
    let last = 0;
    let born = 0;
    // Lines are drawn at full resolution, the ray-marched hall below it.
    const dpr = Math.min(window.devicePixelRatio, small ? 2 : 1.5);
    let scale = (small ? 0.8 : 0.72) / dpr;
    const network: NetworkState = {
      outside: 0, hall: 0, browser: 0, gates: 0, tree: 0, split: 0, beyond: 0, flow: 0,
    };
    const pointer = { x: 0, y: 0 };
    const look = { x: 0, y: 0 };
    let slow = 0;
    let dirty = true;

    const resize = () => {
      renderer?.resize(
        Math.round(window.innerWidth * dpr),
        Math.round(window.innerHeight * dpr),
        scale,
      );
      dirty = true;
    };

    // The structures of a chapter draw themselves in, with a burst of traffic behind them.
    const assemble = (name: ShotName) => {
      const zones = ASSEMBLE[name]?.filter((zone) => network[zone] === 0);
      if (!zones?.length) return;
      for (const zone of zones) network[zone] = 0.001;
      gsap.to(network, {
        ...Object.fromEntries(zones.map((zone) => [zone, 1])),
        duration: name === "hero" ? 4 : 2.6,
        ease: "power2.inOut",
      });
      gsap.fromTo(network, { flow: 1 }, { flow: 0, duration: 4.5, ease: "power1.in", overwrite: "auto" });
    };

    const fallBack = () => {
      useStills = true;
      canvas.hidden = true;
      setStill(shot ?? "hero");
    };

    // Lower the resolution when frames take too long; give up if that isn't enough.
    const watchSpeed = (dt: number) => {
      slow = dt > 27 && dt < 400 ? slow + 1 : Math.max(0, slow - 1);
      if (slow < 14) return;
      slow = 0;
      if (scale * dpr > 0.36) {
        scale *= 0.78;
        resize();
      } else if (dt > 90) fallBack();
    };

    const tick = (now: number) => {
      raf = 0;
      const dt = last ? now - last : 16;
      last = now;

      const { frame, name } = locate(keys, window.scrollY + window.innerHeight / 2);
      if (name !== shot) {
        shot = name;
        dirty = true;
        // Until the shader is ready, stills keep light text readable. The hero starts in plain fog.
        if (useStills || (!renderer && name !== "hero")) setStill(name);
      }
      if (useStills || !renderer) return;
      if (!reduced.matches) assemble(name);

      if (reduced.matches) {
        if (dirty) renderer.draw(sample(SHOTS[shot], 0.4), 3, 1, assembled);
        dirty = false;
        return;
      }

      const follow = 1 - Math.exp(-Math.min(dt, 60) / 170);
      const target = frame;
      const before = current;
      current = current ? mixFrames(current, target, follow) : target;
      const moving = !before || Math.abs(target.z - current.z) > 0.004
        || Math.abs(target.exposure - current.exposure) > 0.002;

      look.x += (pointer.x - look.x) * follow * 0.5;
      look.y += (pointer.y - look.y) * follow * 0.5;
      const turning = Math.abs(pointer.x - look.x) + Math.abs(pointer.y - look.y) > 0.004;

      const intro = easeOut(Math.min((now - born) / INTRO_MS, 1));
      // Fog and water drift only while the scene is the subject, not behind text.
      const alive = intro < 1 || SHOTS[shot].exposure >= 0.95 || gsap.isTweening(network);
      if (moving || alive || dirty || turning) {
        const view = {
          ...current,
          x: current.x + look.x * 0.22,
          y: current.y - look.y * 0.12,
          yaw: current.yaw + look.x * 0.022,
          pitch: current.pitch - look.y * 0.012,
        };
        renderer.draw(view, now / 1000, intro, network);
        dirty = false;
        if (intro === 1) watchSpeed(dt);
        request();
      } else last = 0;
    };

    const request = () => {
      if (!raf && !document.hidden && !disposed) raf = requestAnimationFrame(tick);
    };
    const wake = () => {
      last = 0;
      dirty = true;
      request();
    };
    const relayout = () => {
      keys = readKeys();
      resize();
      wake();
    };
    const onPointer = (event: PointerEvent) => {
      if (event.pointerType !== "mouse" || reduced.matches) return;
      pointer.x = (event.clientX / window.innerWidth) * 2 - 1;
      pointer.y = (event.clientY / window.innerHeight) * 2 - 1;
      request();
    };
    const onLost = (event: Event) => {
      event.preventDefault();
      renderer = null;
      fallBack();
    };

    const layout = new ResizeObserver(relayout);
    layout.observe(document.body);
    window.addEventListener("scroll", request, { passive: true });
    window.addEventListener("resize", relayout);
    window.addEventListener("pointermove", onPointer, { passive: true });
    document.addEventListener("visibilitychange", wake);
    reduced.addEventListener("change", wake);
    canvas.addEventListener("webglcontextlost", onLost);
    request();

    void createRenderer(canvas).then((created) => {
      if (disposed) return created?.dispose();
      if (!created) return fallBack();
      renderer = created;
      born = performance.now();
      canvas.dataset.ready = "";
      resize();
      wake();
    });

    return () => {
      disposed = true;
      cancelAnimationFrame(raf);
      layout.disconnect();
      window.removeEventListener("scroll", request);
      window.removeEventListener("resize", relayout);
      window.removeEventListener("pointermove", onPointer);
      gsap.killTweensOf(network);
      document.removeEventListener("visibilitychange", wake);
      reduced.removeEventListener("change", wake);
      canvas.removeEventListener("webglcontextlost", onLost);
      renderer?.dispose();
    };
  }, []);

  return (
    <div className={styles.scene} aria-hidden="true">
      {still && (
        // Decorative, already sized and compressed.
        <img key={still} src={`/stills/${still}.webp`} alt="" className={styles.still} />
      )}
      <canvas ref={canvasRef} className={styles.canvas} />
    </div>
  );
}
