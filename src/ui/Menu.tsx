"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { sectionForPath, sections } from "../content/sections";
import styles from "./Menu.module.css";

// Plain links, so the menu works before (and without) JavaScript. The client
// hook only marks the current section.
export function Menu({ name }: { name: string }) {
  const pathname = usePathname();
  const current = sectionForPath(pathname);

  return (
    <header className={styles.menu}>
      <Link href="/" className={styles.home} aria-current={pathname === "/" ? "page" : undefined}>
        {name}
        <span className={styles.hint}>Island</span>
      </Link>
      <nav aria-label="Sections">
        <ul className={styles.links}>
          {sections.map((section) => (
            <li key={section.id}>
              <Link
                href={section.route}
                aria-current={current?.id !== section.id ? undefined : pathname === section.route ? "page" : "true"}
              >
                {section.title}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
    </header>
  );
}
