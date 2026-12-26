"use client";

import { useEffect, useRef } from "react";
import { site } from "@/content/site";
import styles from "./Header.module.css";

/** Sits on the hero, leaves when you scroll down and returns when you scroll up. */
export function Header() {
  const ref = useRef<HTMLElement>(null);

  useEffect(() => {
    let last = window.scrollY;
    const onScroll = () => {
      const y = window.scrollY;
      if (Math.abs(y - last) < 6) return;
      const top = y < window.innerHeight * 0.5;
      ref.current!.dataset.state = top ? "top" : y < last ? "shown" : "hidden";
      last = y;
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <header ref={ref} className={styles.header} data-state="top">
      <a href="#top" className={styles.name}>{site.shortName}</a>
      <nav aria-label="Main">
        <ul className={styles.list}>
          <li className={styles.extra}><a href="#approach">Approach</a></li>
          <li><a href="#projects">Projects</a></li>
          <li className={styles.extra}><a href="#stack">Stack</a></li>
          <li><a href="#contact">Contact</a></li>
        </ul>
      </nav>
    </header>
  );
}
