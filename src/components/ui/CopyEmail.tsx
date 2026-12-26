"use client";

import { useEffect, useState } from "react";
import styles from "./CopyEmail.module.css";

const LABELS = { idle: "Copy address", copied: "Copied", failed: "Couldn’t copy. Select the address instead." };

export function CopyEmail({ email }: { email: string }) {
  const [state, setState] = useState<keyof typeof LABELS>("idle");

  useEffect(() => {
    if (state === "idle") return;
    const timer = setTimeout(() => setState("idle"), 2500);
    return () => clearTimeout(timer);
  }, [state]);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(email);
      setState("copied");
    } catch {
      setState("failed");
    }
  };

  return (
    <button type="button" className={styles.copy} onClick={copy}>
      <span aria-live="polite">{LABELS[state]}</span>
    </button>
  );
}
