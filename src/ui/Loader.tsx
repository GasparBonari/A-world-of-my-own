"use client";

import Image from "next/image";
import { useWorldStore } from "../state/worldStore";
import styles from "./Loader.module.css";

export function Loader({ reducedMotion }: { reducedMotion: boolean }) {
  const progress = useWorldStore((state) => state.progress);

  return (
    <div className={styles.loader} data-reduced-motion={reducedMotion}>
      <div className={styles.scene} aria-hidden="true">
        <div className={styles.character}>
          <Image className={styles.sprite} src="/assets/sprites/character-wave.png" alt=""
            width={1152} height={56} loading="eager" />
        </div>
      </div>
      <p className={styles.status} role="status">Loading the island…</p>
      <div className={styles.meter}>
        <div className={styles.track} data-indeterminate={!progress}>
          <progress aria-label="Island asset loading" max={100} value={progress || undefined} />
        </div>
        {progress > 0 && <span aria-hidden="true" className={styles.percent}>{progress}%</span>}
      </div>
    </div>
  );
}
