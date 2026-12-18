import type { ReactNode } from "react";
import type { Link } from "../../content/types";
import { mountain, smallCloud, sun, wideCloud } from "../skyArt";
import { SocialLink } from "../SocialLink";
import { Sprite } from "../Sprite";
import styles from "./sections.module.css";

// Small building blocks shared by every section. No hooks, so they render in
// server pages and client panels alike.

export function SectionHeader({ eyebrow, title, children }: { eyebrow?: string; title: string; children?: ReactNode }) {
  return (
    <header className={styles.header}>
      {eyebrow && <p className={styles.eyebrow}>{eyebrow}</p>}
      <h1 className={styles.title}>{title}</h1>
      {children}
      <PageSky />
    </header>
  );
}

/** The hero's skyline standing on the header's rule, in the page's ink. Still, so it needs no motion setting. */
function PageSky() {
  return (
    <div className={styles.sky} aria-hidden="true">
      <Sprite art={mountain} className={styles.mountain} />
      <Sprite art={sun} className={styles.sun} />
      <Sprite art={wideCloud} className={styles.wideCloud} />
      <Sprite art={smallCloud} className={styles.smallCloud} />
    </div>
  );
}

export function LinkList({ links, icons }: { links: Link[]; icons?: boolean }) {
  return (
    <ul className={styles.linkList}>
      {links.map((link) => (
        <li key={link.href}>
          {icons ? <SocialLink {...link} /> : <a href={link.href}>{link.label}</a>}
        </li>
      ))}
    </ul>
  );
}

export function Note({ children }: { children: ReactNode }) {
  return <p className={styles.note}>{children}</p>;
}
