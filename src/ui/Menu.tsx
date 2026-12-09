"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { MouseEvent } from "react";
import { sectionForPath, sections, type SectionId } from "../content/sections";
import { useUiStore } from "../state/uiStore";
import { useWorldStore } from "../state/worldStore";
import styles from "./Menu.module.css";

// Plain links, so the menu works before (and without) JavaScript. On the
// island they open panels instead of leaving the world.
export function Menu({ name }: { name: string }) {
  const pathname = usePathname();
  const panel = useUiStore((state) => state.panel);
  const onIsland = pathname === "/";
  const current = sectionForPath(onIsland && panel ? `/${panel}` : pathname);

  function openPanel(event: MouseEvent, id: SectionId) {
    if (!onIsland || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    const world = useWorldStore.getState();
    if (world.arrival === "flight") world.land(true);
    useUiStore.getState().open(id);
    world.travelTo(id);
  }

  return (
    <header className={styles.menu}>
      <Link href="/" className={styles.home} aria-current={onIsland && !panel ? "page" : undefined}>
        {name}
        <span className={styles.hint}>Island</span>
      </Link>
      <nav aria-label="Sections">
        <ul className={styles.links}>
          {sections.map((section) => (
            <li key={section.id}>
              <Link
                href={section.route}
                onClick={(event) => openPanel(event, section.id)}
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
