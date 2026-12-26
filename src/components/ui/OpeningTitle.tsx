"use client";

import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useRef } from "react";
import styles from "./OpeningTitle.module.css";

gsap.registerPlugin(useGSAP, ScrollTrigger);

interface Props {
  lines: string[];
  id?: string;
  size?: "large" | "medium";
}

/**
 * A heading that opens from narrow to wide as it scrolls in, like the slit in the slab.
 * Lines never wrap, so changing their width can't move the layout.
 */
export function OpeningTitle({ lines, id, size = "large" }: Props) {
  const ref = useRef<HTMLHeadingElement>(null);

  useGSAP(
    () => {
      gsap.matchMedia().add("(prefers-reduced-motion: no-preference)", () => {
        gsap.from(ref.current, {
          "--w": 50,
          ease: "power2.out",
          scrollTrigger: { trigger: ref.current, start: "top bottom", end: "top 45%", scrub: 0.4 },
        });
      });
    },
    { scope: ref },
  );

  return (
    <h2 ref={ref} id={id} className={`${styles.title} ${styles[size]}`}>
      {lines.map((line, i) => (
        <span key={line} className={styles.line}>
          {line}
          {i < lines.length - 1 && " "}
        </span>
      ))}
    </h2>
  );
}
