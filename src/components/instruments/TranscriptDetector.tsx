"use client";

import { useState } from "react";
import { score, SIGNALS, THRESHOLD, type SignalId } from "@/lib/detector";
import styles from "./TranscriptDetector.module.css";

const MIN = -5;
const MAX = 18;
const position = (value: number) => ((value - MIN) / (MAX - MIN)) * 100;

/** Change what is on the page and watch AcadPath's detector make up its mind. */
export function TranscriptDetector() {
  const [active, setActive] = useState<ReadonlySet<SignalId>>(new Set(["url", "login"]));
  const { total, onTranscript } = score(active);
  const has = (id: SignalId) => active.has(id) || undefined;

  const toggle = (id: SignalId) => {
    const next = new Set(active);
    if (!next.delete(id)) next.add(id);
    setActive(next);
  };

  return (
    <figure className={styles.figure}>
      <div className={styles.screen} data-captured={onTranscript || undefined} aria-hidden="true">
        <div className={styles.bar}>
          portal.example.edu/{active.has("url") ? <b>transcript</b> : "home"}
        </div>
        <div className={styles.page}>
          <div className={styles.tab} data-on={has("title")}>Student transcript</div>
          <div className={styles.heading} data-on={has("heading")}>Academic transcript</div>
          <div className={styles.gpa} data-on={has("gpa")}>GPA and credits</div>
          <div className={styles.table}>
            <div className={styles.columns} data-on={has("table")}>
              <span>Course</span><span>Credits</span><span>Grade</span>
            </div>
            {["A", "B+", "A−"].map((grade, i) => (
              <div key={grade} className={styles.row}>
                <i /><i /><em data-on={has("grades")}>{grade}</em>
                <small data-on={has("semesters")}>{["Fall", "Fall", "Spring"][i]}</small>
              </div>
            ))}
          </div>
          <div className={styles.login} data-on={has("login")}>
            <span>Password</span><span>••••••••</span>
          </div>
        </div>
      </div>

      <div className={styles.meter} aria-hidden="true">
        <span className={styles.fill} style={{ transform: `scaleX(${position(total) / 100})` }} />
        <span className={styles.mark} style={{ left: `${position(THRESHOLD)}%` }} />
      </div>
      <p className={styles.result} role="status">
        <strong>{total < 0 ? `−${-total}` : total} {Math.abs(total) === 1 ? "point" : "points"}.</strong>{" "}
        {onTranscript ? "This is the transcript, so the page is captured." : `Not a transcript yet. It takes ${THRESHOLD}.`}
      </p>

      <fieldset className={styles.signals}>
        <legend>What the detector finds on the page</legend>
        {SIGNALS.map((s) => (
          <label key={s.id}>
            <input type="checkbox" checked={active.has(s.id)} onChange={() => toggle(s.id)} />
            <span>{s.label}</span>
            <span className={styles.points}>{s.points > 0 ? `+${s.points}` : `−${-s.points}`}</span>
          </label>
        ))}
      </fieldset>
    </figure>
  );
}
