import { site } from "@/content/site";
import styles from "./Header.module.css";

export function Header() {
  return (
    <header className={styles.header}>
      <a href="#top" className={styles.name}>{site.shortName}</a>
      <nav aria-label="Main">
        <ul className={styles.list}>
          <li className={styles.extra}><a href="#approach">Approach</a></li>
          <li><a href="#projects">Projects</a></li>
          <li className={styles.extra}><a href="#stack">Stack</a></li>
          <li><a href="#contact">Contact</a></li>
        </ul>
      </nav>
    </header>
  );
}
