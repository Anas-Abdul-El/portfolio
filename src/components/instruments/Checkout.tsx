"use client";

import { useEffect, useState } from "react";
import { cartFor, checkout, STEPS, type Scenario } from "@/lib/checkout";
import styles from "./Checkout.module.css";

const SCENARIOS: { id: Scenario; label: string }[] = [
  { id: "ok", label: "Everything is in stock" },
  { id: "short", label: "One book is short" },
  { id: "crash", label: "The connection drops halfway" },
];

const STEP_MS = 520;

/** Runs the Bookstore API's checkout one statement at a time. */
export function Checkout() {
  const [scenario, setScenario] = useState<Scenario>("crash");
  /** Statements started so far. -1 means the order hasn't been placed. */
  const [cursor, setCursor] = useState(-1);

  const lines = cartFor(scenario);
  const outcome = checkout(lines, scenario);
  const last = outcome.stopsAt ?? STEPS.length;
  const running = cursor >= 0 && cursor < last;
  const finished = cursor >= last;
  const failed = finished && outcome.stopsAt !== null;

  useEffect(() => {
    if (!running) return;
    const timer = setTimeout(() => setCursor((c) => c + 1), STEP_MS);
    return () => clearTimeout(timer);
  }, [running, cursor]);

  const choose = (next: Scenario) => {
    setScenario(next);
    setCursor(-1);
  };

  const stateOf = (i: number) => {
    if (cursor < 0) return "waiting";
    if (failed) {
      if (i === outcome.stopsAt) return "failed";
      if (i > outcome.stopsAt!) return "skipped";
      return STEPS[i]!.writes ? "undone" : "done";
    }
    if (i < cursor) return "done";
    return i === cursor ? "running" : "waiting";
  };
  const NOTES: Record<string, string> = {
    waiting: "", running: "running", done: "done", failed: "failed", skipped: "never ran", undone: "undone",
  };

  return (
    <figure className={styles.figure}>
      <div className={styles.controls}>
        <fieldset className={styles.scenarios}>
          <legend>Two copies of Book A and three of Book B are in the cart. What happens at checkout?</legend>
          {SCENARIOS.map((s) => (
            <label key={s.id}>
              <input type="radio" name="scenario" checked={scenario === s.id} onChange={() => choose(s.id)} />
              {s.label}
            </label>
          ))}
        </fieldset>
        <button type="button" className={styles.run} disabled={running} onClick={() => setCursor(0)}>
          {finished ? "Place it again" : "Place the order"}
        </button>
      </div>

      <ol className={styles.steps} data-end={finished ? (failed ? "rollback" : "commit") : undefined}>
        {STEPS.map((step, i) => (
          <li key={step.id} data-state={stateOf(i)}>
            <span>{step.label}</span>
            <span className={styles.note}>{NOTES[stateOf(i)]}</span>
          </li>
        ))}
      </ol>

      <div className={styles.after}>
        <table>
          <caption>Stock in the database</caption>
          <thead>
            <tr><th scope="col">Book</th><th scope="col">Before</th><th scope="col">After</th></tr>
          </thead>
          <tbody>
            {lines.map((line, i) => (
              <tr key={line.title}>
                <th scope="row">{line.title}</th>
                <td>{line.stock}</td>
                <td>{finished ? outcome.stockAfter[i] : "…"}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className={styles.message} role="status">
          {finished ? outcome.message : running ? "Transaction open." : ""}
        </p>
      </div>
    </figure>
  );
}
