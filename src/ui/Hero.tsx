"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, type MouseEvent, type ReactNode } from "react";
import { useReducedMotion, useSettingsStore } from "../state/settingsStore";
import { useUiStore } from "../state/uiStore";
import { useWorldStore } from "../state/worldStore";
import { Loader } from "./Loader";
import styles from "./Hero.module.css";

function openPortfolio(event: MouseEvent<HTMLAnchorElement>) {
  if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  event.preventDefault();
  useUiStore.getState().open("projects");
}

export function Hero({ name, role, pitch, world, children }: {
  name: string;
  role: string;
  pitch: string;
  world: ReactNode;
  children: ReactNode;
}) {
  const main = useRef<HTMLElement>(null);
  const foreground = useRef<HTMLDivElement>(null);
  const card = useRef<HTMLElement>(null);
  const status = useWorldStore((state) => state.status);
  const dismissed = useUiStore((state) => state.heroDismissed);
  const lite = useSettingsStore((state) => state.lite);
  const reducedMotion = useReducedMotion();
  const playing = status === "ready" && dismissed && !lite;
  const note = lite ? "Lite mode is on."
    : status === "unsupported" ? "This browser does not support WebGL2."
    : status === "failed" || status === "lost" ? "The island is unavailable. You can still browse the portfolio."
    : null;

  useEffect(() => {
    const hero = card.current;
    const controls = foreground.current;
    if (!hero || !controls || dismissed || lite) return;

    const fitAroundHero = () => {
      const { arrival, overviewInset } = useWorldStore.getState();
      if (arrival !== "overview") return;
      const sheet = getComputedStyle(hero).position === "fixed";
      const heroRect = hero.getBoundingClientRect();
      const controlsRect = controls.getBoundingClientRect();
      const left = sheet ? 0 : heroRect.right;
      const bottom = sheet ? window.innerHeight - heroRect.top : 0;
      const top = sheet ? controlsRect.bottom : controlsRect.top;
      if (left !== overviewInset.left || bottom !== overviewInset.bottom || top !== overviewInset.top) {
        useWorldStore.setState({ overviewInset: { left, bottom, top } });
      }
    };

    fitAroundHero();
    const observer = new ResizeObserver(fitAroundHero);
    observer.observe(hero);
    observer.observe(controls);
    window.addEventListener("resize", fitAroundHero);
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", fitAroundHero);
    };
  }, [dismissed, lite]);

  useEffect(() => {
    if ((!lite && status !== "failed" && status !== "lost") || !dismissed) return;
    if (useWorldStore.getState().arrival === "flight") {
      useWorldStore.getState().resetArrival();
      useUiStore.setState({ heroDismissed: false });
    }
    if (document.activeElement === document.body) main.current?.focus();
  }, [status, dismissed, lite]);

  return (
    <main id="main" ref={main} tabIndex={-1} className={styles.main}>
      {/* Only without a running world, so the normal path never requests it. */}
      {note && <Image className={styles.still} src="/content/island-share.png" alt="" fill sizes="100vw" />}
      <div className={styles.foreground} ref={foreground}>
        {playing && <h1 className="mw-sr">{name}&apos;s island</h1>}
        <section ref={card} className={styles.hero} aria-labelledby="hero-title" inert={playing}
          data-dismissed={playing} data-reduced-motion={reducedMotion}>
          <h1 id="hero-title">{name}</h1>
          <p className={styles.role}>{role}</p>
          <p className={styles.pitch}>{pitch}</p>
          <div className={styles.actions}>
            {!note && (
              <button type="button" className={styles.explore} disabled={status !== "ready"} onClick={() => {
                if (!useWorldStore.getState().startArrival(reducedMotion)) return;
                main.current?.focus();
                useUiStore.setState({ heroDismissed: true });
              }}>
                Explore the island
              </button>
            )}
            <Link href="/projects" prefetch={false} onClick={openPortfolio}>View portfolio</Link>
          </div>
          {note && <p className={styles.note} role="status">{note}</p>}
          {status === "loading" && !lite && <Loader />}
        </section>
        {children}
      </div>
      {world}
    </main>
  );
}
