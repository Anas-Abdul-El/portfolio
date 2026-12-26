import { OpeningTitle } from "@/components/ui/OpeningTitle";
import styles from "./Approach.module.css";

export function Approach() {
  return (
    <section id="approach" className={styles.section} data-shot="approach" aria-labelledby="approach-title">
      <OpeningTitle id="approach-title" lines={["Working isn’t", "the same as", "understood"]} />
      <div className={styles.text}>
        <p className={styles.lead}>
          I’m drawn to the backend because that’s where the hard questions are. Who is allowed to do
          this? What if two requests arrive together? What is left behind when something fails halfway?
        </p>
        <p>
          I’d rather know why a system behaves the way it does than get it running and move on. So I
          give each layer one job, check input where it enters, and write the reason for a decision
          next to the code that makes it.
        </p>
        <p>
          That’s also how I came to care about architecture: most bugs I want to avoid are decided by
          where a responsibility lives, long before anyone writes the line that breaks.
        </p>
      </div>
    </section>
  );
}
