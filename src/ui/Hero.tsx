"use client";

import Link from "next/link";
import { useEffect, useRef, type MouseEvent, type ReactNode } from "react";
import { useSettingsStore } from "../state/settingsStore";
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
  const status = useWorldStore((state) => state.status);
  const dismissed = useUiStore((state) => state.heroDismissed);
  const lite = useSettingsStore((state) => state.lite);
  const playing = status === "ready" && dismissed && !lite;
  const note = lite ? "Lite mode is on."
    : status === "unsupported" ? "This browser does not support WebGL2."
    : status === "failed" || status === "lost" ? "The island is unavailable. You can still browse the portfolio."
    : null;

  useEffect(() => {
    const element = foreground.current;
    if (!element || dismissed || lite) return;

    function fitAroundHero() {
      if (!element || useWorldStore.getState().arrival !== "overview") return;
      const { right, bottom } = element.getBoundingClientRect();
      const wide = window.innerWidth > window.innerHeight;
      useWorldStore.setState({ overviewInset: wide
        ? { left: right, bottom: 0 }
        : { left: 0, bottom: 0, top: bottom } });
    }

    fitAroundHero();
    window.addEventListener("resize", fitAroundHero);
    return () => window.removeEventListener("resize", fitAroundHero);
  }, [dismissed, lite, status]);

  useEffect(() => {
    if ((status !== "failed" && status !== "lost") || !dismissed) return;
    if (document.activeElement === document.body) main.current?.focus();
  }, [status, dismissed]);

  return (
    <main id="main" ref={main} tabIndex={-1} className={styles.main}>
      <div className={styles.foreground} ref={foreground}>
        {playing ? <h1 className="mw-sr">{name}&apos;s island</h1> : (
          <section className={styles.hero} aria-labelledby="hero-title">
            <h1 id="hero-title">{name}</h1>
            <p className={styles.role}>{role}</p>
            <p className={styles.pitch}>{pitch}</p>
            <div className={styles.actions}>
              {!note && (
                <button type="button" className={styles.explore} disabled={status !== "ready"} onClick={() => {
                  if (!useWorldStore.getState().land()) return;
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
        )}
        {children}
      </div>
      {world}
    </main>
  );
}
