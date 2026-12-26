import { CopyEmail } from "@/components/ui/CopyEmail";
import { OpeningTitle } from "@/components/ui/OpeningTitle";
import { site } from "@/content/site";
import styles from "./Contact.module.css";

export function Contact() {
  return (
    <section id="contact" className={styles.section} data-shot="contact" aria-labelledby="contact-title">
      <OpeningTitle id="contact-title" lines={["Tell me what", "you’re building"]} />
      <p className={styles.text}>
        I’m open to remote software engineering roles, and happy to talk through anything you’ve read here.
      </p>
      <p className={styles.email}>
        <a href={`mailto:${site.email}`}>{site.email}</a>
        <CopyEmail email={site.email} />
      </p>
      <footer className={styles.footer}>
        <a href={site.github}>GitHub</a>
        <span>Tripoli, Lebanon</span>
        <a href="#top">Back to the start</a>
      </footer>
    </section>
  );
}
