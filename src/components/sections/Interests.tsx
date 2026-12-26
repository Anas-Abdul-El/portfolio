import { OpeningTitle } from "@/components/ui/OpeningTitle";
import { interests } from "@/content/interests";
import styles from "./Interests.module.css";

export function Interests() {
  return (
    <>
      <section className={styles.section} data-shot="interests" aria-labelledby="interests-title">
        <OpeningTitle id="interests-title" size="medium" lines={["What I keep", "reading about"]} />
        <dl className={styles.list}>
          {interests.map(({ topic, text }) => (
            <div key={topic}>
              <dt>{topic}</dt>
              <dd>{text}</dd>
            </div>
          ))}
        </dl>
      </section>
      <div className={styles.exit} data-shot="exit" aria-hidden="true" />
    </>
  );
}
