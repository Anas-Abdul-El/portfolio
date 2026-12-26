import type { ComponentType } from "react";
import { AddressGate } from "@/components/instruments/AddressGate";
import { Checkout } from "@/components/instruments/Checkout";
import { OrderSplit } from "@/components/instruments/OrderSplit";
import { TranscriptDetector } from "@/components/instruments/TranscriptDetector";
import { OpeningTitle } from "@/components/ui/OpeningTitle";
import { alsoBuilt, projects, type Project } from "@/content/projects";
import styles from "./Projects.module.css";

const instruments: Record<Project["slug"], ComponentType> = {
  acadpath: TranscriptDetector,
  v2: AddressGate,
  bookstore: Checkout,
  vendor: OrderSplit,
};

function Story({ project }: { project: Project }) {
  const Instrument = instruments[project.slug];
  const titleId = `${project.slug}-title`;

  return (
    <article id={project.slug} className={`${styles.story} ${styles[project.slug]}`} aria-labelledby={titleId}>
      <header className={styles.open} data-shot={project.shots.open}>
        <p className={styles.name}>{project.name}</p>
        <OpeningTitle id={titleId} lines={project.title} />
        <p className={styles.summary}>{project.summary}</p>
      </header>

      <div className={styles.body} data-shot={project.shots.body}>
        <div className={styles.brief}>
          <div>
            <h3>The problem</h3>
            <p>{project.problem}</p>
          </div>
          <div>
            <h3>What I built</h3>
            <p>{project.solution}</p>
          </div>
        </div>

        <div className={styles.instrument}>
          <Instrument />
        </div>

        <div className={styles.route}>
          <h3>How it fits together</h3>
          <ol className={styles.path}>
            {project.path.map((step) => (
              <li key={step.name}>
                <span className={styles.step}>{step.name}</span>
                <span className={styles.note}>{step.note}</span>
              </li>
            ))}
          </ol>
        </div>

        <div className={styles.decisions}>
          <h3>Decisions</h3>
          <ul>
            {project.decisions.map((d) => (
              <li key={d.title}>
                <h4>{d.title}</h4>
                <p>{d.text}</p>
                <a href={d.source.href}><code>{d.source.label}</code></a>
              </li>
            ))}
          </ul>
        </div>

        <aside className={styles.challenge}>
          <h3>{project.challenge.title}</h3>
          <p>{project.challenge.text}</p>
        </aside>

        <footer className={styles.end}>
          <p>Built with {new Intl.ListFormat("en").format(project.tech)}.</p>
          <ul>
            {project.links.map((link) => (
              <li key={link.href}><a href={link.href}>{link.label}</a></li>
            ))}
          </ul>
        </footer>
      </div>
    </article>
  );
}

export function Projects() {
  return (
    <section id="projects" aria-label="Projects">
      {projects.map((project) => <Story key={project.slug} project={project} />)}
      <div className={styles.also}>
        <h3>Also on GitHub</h3>
        <ul>
          {alsoBuilt.map((p) => (
            <li key={p.name}><a href={p.href}>{p.name}</a> {p.text}</li>
          ))}
        </ul>
      </div>
    </section>
  );
}
