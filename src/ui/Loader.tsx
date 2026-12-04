"use client";

import { useWorldStore } from "../state/worldStore";
import styles from "./Loader.module.css";

export function Loader() {
  const progress = useWorldStore((state) => state.progress);

  return (
    <div className={styles.loader}>
      <span role="status">Loading the island…</span>
      <progress aria-label="Island asset loading" max={100} value={progress || undefined} />
    </div>
  );
}
