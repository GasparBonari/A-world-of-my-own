import type { ReactNode } from "react";
import { filled, type Link } from "../../content/types";
import { SocialLink } from "../SocialLink";
import styles from "./sections.module.css";

// Small building blocks shared by every section. No hooks, so they render in
// server pages and client panels alike.

export function SectionHeader({ eyebrow, title, children }: { eyebrow?: string; title: string; children?: ReactNode }) {
  return (
    <header className={styles.header}>
      {eyebrow && <p className={styles.eyebrow}>{eyebrow}</p>}
      <h1 className={styles.title}>{title}</h1>
      {children}
    </header>
  );
}

export function Tags({ items, label }: { items: string[]; label: string }) {
  const visible = filled(items);
  if (visible.length === 0) return null;
  return (
    <ul className={styles.tags} aria-label={label}>
      {visible.map((item) => (
        <li key={item}>{item}</li>
      ))}
    </ul>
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
