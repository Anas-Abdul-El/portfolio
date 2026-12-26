import { site } from "@/content/site";
import styles from "./Hero.module.css";

export function Hero() {
  return (
    <>
      <section id="top" className={styles.hero} data-shot="hero" aria-labelledby="name">
        <div className={styles.copy}>
          <h1 id="name" className={styles.name}>
            <span>Anas Ahmad</span> <span>Abdul El</span>
          </h1>
          <p className={styles.headline}>I build the part of software you never see.</p>
          <p className={styles.intro}>
            Computer science student and {site.role.toLowerCase()} in Tripoli, Lebanon.
          </p>
          <div className={styles.actions}>
            <a className={styles.primary} href="#projects">See the projects</a>
            <a href={site.github}>GitHub</a>
            <a href="#contact">Contact</a>
          </div>
        </div>
      </section>
      <div className={styles.threshold} data-shot="threshold" aria-hidden="true" />
    </>
  );
}
