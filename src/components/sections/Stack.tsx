"use client";

import { useState } from "react";
import { OpeningTitle } from "@/components/ui/OpeningTitle";
import { projects, type Project } from "@/content/projects";
import { stack } from "@/content/stack";
import styles from "./Stack.module.css";

export function Stack() {
  const [picked, setPicked] = useState<Project["slug"] | null>(null);

  return (
    <section id="stack" className={styles.section} data-shot="stack" aria-labelledby="stack-title">
      <OpeningTitle id="stack-title" size="medium" lines={["What I work with"]} />
      <div className={styles.filter}>
        <p id="stack-filter">Every tool here is used in a project above. Pick one to see its parts.</p>
        <div role="group" aria-labelledby="stack-filter" className={styles.buttons}>
          {projects.map((p) => (
            <button
              key={p.slug}
              type="button"
              aria-pressed={picked === p.slug}
              onClick={() => setPicked(picked === p.slug ? null : p.slug)}
            >
              {p.name}
            </button>
          ))}
        </div>
      </div>
      <dl className={styles.groups}>
        {stack.map(({ group, tools }) => (
          <div key={group} className={styles.group}>
            <dt>{group}</dt>
            <dd>
              <ul>
                {tools.map((tool) => {
                  const off = picked !== null && !tool.usedIn.includes(picked);
                  return (
                    <li key={tool.name} data-off={off || undefined}>
                      {tool.name}
                      {off && <span className="sr-only"> (not used)</span>}
                    </li>
                  );
                })}
              </ul>
            </dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
