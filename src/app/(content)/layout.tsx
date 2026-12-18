import Link from "next/link";
import type { ReactNode } from "react";
import { profile } from "../../content/profile";
import { wave } from "../../ui/skyArt";
import { Sprite } from "../../ui/Sprite";
import styles from "./ContentLayout.module.css";

// Shared frame for the plain content pages. The group adds no URL segment.
export default function ContentLayout({ children }: { children: ReactNode }) {
  return (
    <>
      <main id="main" tabIndex={-1} className={styles.page}>
        {children}
      </main>
      <footer className={styles.footer}>
        <Sprite art={wave} className={styles.wave} />
        <Link href="/">Back to the island</Link>
        <span className={styles.copyright}>© {profile.name}</span>
      </footer>
    </>
  );
}
