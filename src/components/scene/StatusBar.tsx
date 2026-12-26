import { fileFor, files } from "@/content/code";
import type { ShotName } from "./shots";
import styles from "./StatusBar.module.css";

/** Names the file the background is made of, and links to it. */
export function StatusBar({ shot }: { shot: ShotName }) {
  const { repo, path } = files[fileFor[shot]];
  return (
    <aside className={styles.bar} aria-label="Background source">
      <span className={styles.note}>Background:</span>
      <a href={`https://github.com/Anas-Abdul-El/${repo}/blob/main/${path}`}>
        <span className={styles.dir}>{repo}/{path.slice(0, path.lastIndexOf("/") + 1)}</span>
        {path.slice(path.lastIndexOf("/") + 1)}
      </a>
    </aside>
  );
}
