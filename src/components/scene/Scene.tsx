import { useEffect, useRef, useState } from "react";
import { fileFor, files, type FileName } from "@/content/code";
import { drawCodePage, FONT } from "./code-page.ts";
import { createRenderer, type HallRenderer } from "./renderer.ts";
import { mixFrames, sample, SHOTS, type Frame, type ShotName } from "./shots.ts";
import { StatusBar } from "./StatusBar.tsx";
import styles from "./Scene.module.css";

interface Key {
  at: number;
  name: ShotName;
  frame: Frame;
}

const INTRO_MS = 2800;
const SWAP_MS = 900;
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
  const [visible, setVisible] = useState<ShotName>("hero");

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
    const dpr = Math.min(window.devicePixelRatio, 2);
    let scale = (small ? 0.8 : 0.72) / dpr;
    const pages = new Map<FileName, HTMLCanvasElement>();
    let from: FileName = "refreshToken";
    let to: FileName = "refreshToken";
    let swappedAt = -SWAP_MS;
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

    const pageOf = (file: FileName) => {
      let page = pages.get(file);
      if (!page) pages.set(file, (page = drawCodePage(files[file].text, dpr)));
      return page;
    };
    const codeState = (swap: number) => ({
      from: pageOf(from),
      to: pageOf(to),
      swap,
      // The file scrolls slower than the page, so it reads as something behind it.
      scroll: window.scrollY * dpr * 0.3,
    });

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
        setVisible(name);
        if (fileFor[name] !== to) {
          from = to;
          to = fileFor[name];
          swappedAt = now;
        }
        // Until the shader is ready, stills keep light text readable. The hero starts in plain fog.
        if (useStills || (!renderer && name !== "hero")) setStill(name);
      }
      if (useStills || !renderer) return;

      if (reduced.matches) {
        if (dirty) renderer.draw(sample(SHOTS[shot], 0.4), 3, 1, { ...codeState(1), scroll: 0 });
        dirty = false;
        return;
      }

      const follow = 1 - Math.exp(-Math.min(dt, 60) / 170);
      const target = frame;
      const before = current;
      current = current ? mixFrames(current, target, follow) : target;
      const moving = !before || Math.abs(target.z - current.z) > 0.004
        || Math.abs(target.exposure - current.exposure) > 0.002;

      const intro = easeOut(Math.min((now - born) / INTRO_MS, 1));
      // Fog and water drift only while the scene is the subject, not behind text.
      const swap = Math.min((now - swappedAt) / SWAP_MS, 1);
      const alive = intro < 1 || swap < 1 || SHOTS[shot].exposure >= 0.95;
      if (moving || alive || dirty) {
        renderer.draw(current, now / 1000, intro, codeState(swap));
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
    const onScroll = () => {
      if (!reduced.matches) dirty = true;
      request();
    };
    const relayout = () => {
      keys = readKeys();
      resize();
      wake();
    };
    const onLost = (event: Event) => {
      event.preventDefault();
      renderer = null;
      fallBack();
    };

    const layout = new ResizeObserver(relayout);
    layout.observe(document.body);
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", relayout);
    document.addEventListener("visibilitychange", wake);
    reduced.addEventListener("change", wake);
    canvas.addEventListener("webglcontextlost", onLost);
    request();

    // The code is drawn once per file, so its font has to be there first.
    const font = document.fonts.load(`700 12px ${FONT}`).catch(() => []);
    void Promise.all([createRenderer(canvas), font]).then(([created]) => {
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
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", relayout);
      document.removeEventListener("visibilitychange", wake);
      reduced.removeEventListener("change", wake);
      canvas.removeEventListener("webglcontextlost", onLost);
      renderer?.dispose();
    };
  }, []);

  return (
    <>
    <div className={styles.scene} aria-hidden="true">
      {still && (
        // Decorative, already sized and compressed.
        <img key={still} src={`/stills/${still}.webp`} alt="" className={styles.still} />
      )}
      <canvas ref={canvasRef} className={styles.canvas} />
    </div>
    <StatusBar shot={visible} />
    </>
  );
}
