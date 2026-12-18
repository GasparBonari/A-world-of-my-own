"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState, type MouseEvent } from "react";
import { sectionForPath, sections, type SectionId } from "../content/sections";
import { useReducedMotion, useSettingsStore } from "../state/settingsStore";
import { useUiStore } from "../state/uiStore";
import { useWorldStore } from "../state/worldStore";
import styles from "./Menu.module.css";

// Plain links, so the menu works before (and without) JavaScript. On the
// island they open panels instead of leaving the world.
export function Menu({ name }: { name: string }) {
  const pathname = usePathname();
  const panel = useUiStore((state) => state.panel);
  const dismissed = useUiStore((state) => state.heroDismissed);
  // The compact menu leaves the page flow, which would lift the hero while it steps out.
  const heroLeaving = useUiStore((state) => state.heroLeaving);
  const onIsland = pathname === "/";
  const lite = useSettingsStore((state) => state.lite);
  const ready = useWorldStore((state) => state.status === "ready");
  const compact = onIsland && ready && dismissed && !heroLeaving && !lite;
  // The full bar rolls away with the hero, then the compact button drops in. Explore skips this under reduced motion.
  const leaving = onIsland && ready && dismissed && heroLeaving && !lite;
  const reducedMotion = useReducedMotion();
  const [expanded, setExpanded] = useState(false);
  const header = useRef<HTMLElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const current = sectionForPath(onIsland && panel ? `/${panel}` : pathname);

  useEffect(() => {
    if (!compact || !expanded) return;

    const dismissOutside = (event: PointerEvent) => {
      if (event.target instanceof Node && !header.current?.contains(event.target)) setExpanded(false);
    };
    const dismissOnEscape = (event: KeyboardEvent) => {
      if (event.key !== "Escape" || document.querySelector("dialog[open]")) return;
      event.preventDefault();
      setExpanded(false);
      trigger.current?.focus();
    };
    window.addEventListener("pointerdown", dismissOutside);
    window.addEventListener("keydown", dismissOnEscape, true);
    return () => {
      window.removeEventListener("pointerdown", dismissOutside);
      window.removeEventListener("keydown", dismissOnEscape, true);
    };
  }, [compact, expanded]);

  function openPanel(event: MouseEvent, id: SectionId) {
    if (!onIsland || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    if (compact) {
      trigger.current?.focus();
      setExpanded(false);
    }
    const world = useWorldStore.getState();
    if (world.arrival === "flight") world.land(true);
    useUiStore.getState().open(id);
    world.travelTo(id);
  }

  return (
    <header className={styles.menu} ref={header} data-compact={compact} data-leaving={leaving || undefined}
      data-motion={compact && reducedMotion ? "reduce" : undefined} inert={leaving} onBlur={(event) => {
      if (compact && event.relatedTarget && !event.currentTarget.contains(event.relatedTarget)) setExpanded(false);
    }}>
      {compact ? (
        <button type="button" className={styles.trigger} ref={trigger} aria-expanded={expanded}
          aria-controls="section-menu" onClick={() => setExpanded(!expanded)}>
          <span className={styles.lines} aria-hidden="true" />
          Menu
        </button>
      ) : (
        <Link href="/" className={styles.home} aria-current={onIsland && !panel ? "page" : undefined}>
          <Image className={styles.mark} src="/brand/island.svg" alt="" width={32} height={32} priority />
          {name}
        </Link>
      )}
      <nav id="section-menu" aria-label="Sections" hidden={compact && !expanded}>
        <ul className={styles.links}>
          {sections.map((section) => (
            <li key={section.id}>
              <Link
                href={section.route}
                className={section.id === "cv" ? styles.cv : undefined}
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
