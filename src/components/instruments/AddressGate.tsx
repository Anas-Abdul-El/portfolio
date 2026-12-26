"use client";

import { useState } from "react";
import { judgeAddress } from "@/lib/address-policy";
import styles from "./AddressGate.module.css";

const EXAMPLES = [
  { ip: "8.8.8.8", label: "A public server" },
  { ip: "169.254.169.254", label: "Cloud metadata" },
  { ip: "::ffff:127.0.0.1", label: "Localhost, disguised" },
  { ip: "64:ff9b::10.0.0.5", label: "A private host, disguised" },
];

/** AcadPath v2's address policy, running on whatever you type. */
export function AddressGate() {
  const [address, setAddress] = useState("::ffff:127.0.0.1");
  const verdict = judgeAddress(address);

  return (
    <figure className={styles.figure}>
      <label htmlFor="address" className={styles.label}>An address the server is asked to visit</label>
      <input
        id="address"
        className={styles.input}
        value={address}
        onChange={(e) => setAddress(e.target.value)}
        spellCheck={false}
        autoComplete="off"
        autoCapitalize="none"
        aria-describedby="address-result"
      />

      <svg className={styles.gate} data-verdict={verdict.kind} viewBox="0 0 600 170" aria-hidden="true">
        <circle cx="300" cy="85" r="74" />
        <circle cx="300" cy="85" r="58" />
        <path className={styles.shutter} d="M300 27a58 58 0 0 1 0 116a58 58 0 0 1 0-116" />
        <path className={styles.before} d="M0 85H240" />
        <path className={styles.after} d="M240 85H600" />
      </svg>

      <p id="address-result" className={styles.result} role="status">
        {verdict.kind === "invalid" ? (
          <><strong>Not an IP address.</strong> Try 192.168.1.1 or ::1.</>
        ) : (
          <><strong>{verdict.kind === "allowed" ? "Allowed." : "Refused."}</strong> {verdict.reason}.</>
        )}
      </p>

      <ul className={styles.examples}>
        {EXAMPLES.map((e) => (
          <li key={e.ip}>
            <button type="button" onClick={() => setAddress(e.ip)} aria-pressed={address === e.ip}>
              <span>{e.label}</span> <code>{e.ip}</code>
            </button>
          </li>
        ))}
      </ul>
    </figure>
  );
}
