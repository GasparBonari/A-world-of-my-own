"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, type MouseEvent, type ReactNode } from "react";
import type { Link as ProfileLink } from "../content/types";
import { useReducedMotion, useSettingsStore, useTimeOfDay } from "../state/settingsStore";
import { useUiStore } from "../state/uiStore";
import { useWorldStore, type LandmarkId } from "../state/worldStore";
import { HeroSky, HeroWave, PortfolioIcon } from "./HeroArt";
import { IslandPins } from "./IslandPins";
import { Loader } from "./Loader";
import { Settings } from "./Settings";
import { SocialLink } from "./SocialLink";
import styles from "./Hero.module.css";

/**
 * The hero leaves when its `hero-out` animation (Hero.module.css, 240 ms) ends. The flight's first frames can
 * hold the animation back, so a timer only covers a page where it never runs, such as a hidden tab.
 */
const heroExitFallbackMs = 900;
const leftHero = () => useUiStore.setState({ heroLeaving: false });

function openPortfolio(event: MouseEvent<HTMLAnchorElement>) {
  if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  event.preventDefault();
  useUiStore.getState().open("projects");
}

export function Hero({ name, role, pitch, links, world, children }: {
  name: string;
  role: string;
  pitch: string;
  links: readonly ProfileLink[];
  world: ReactNode;
  children: ReactNode;
}) {
  const main = useRef<HTMLElement>(null);
  const map = useRef<HTMLDivElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const status = useWorldStore((state) => state.status);
  const mapMode = useWorldStore((state) => state.map);
  const canMap = useWorldStore((state) => state.arrival === "landed" && !state.game);
  const mapButton = useRef<HTMLButtonElement>(null);
  const dismissed = useUiStore((state) => state.heroDismissed);
  const lite = useSettingsStore((state) => state.lite);
  const reducedMotion = useReducedMotion();
  const timeOfDay = useTimeOfDay();
  const playing = status === "ready" && dismissed && !lite;
  const showMapButton = playing && canMap;
  // Explore starts the flight at once; the hero stays a moment to step out of its way (explore). Reduced motion cuts.
  const leaving = useUiStore((state) => state.heroLeaving) && playing;
  const note = lite ? "Lite mode is on."
    : status === "unsupported" ? "This browser does not support WebGL2."
    : status === "failed" || status === "lost" ? "The island is unavailable. You can still browse the portfolio."
    : null;

  useEffect(() => {
    const frame = map.current;
    if (!frame || playing) return;

    const fitMap = () => {
      const { arrival, overviewInset } = useWorldStore.getState();
      if (arrival !== "overview") return;
      const rect = frame.getBoundingClientRect();
      const left = rect.left;
      const top = rect.top + window.scrollY;
      const bottom = Math.max(0, window.innerHeight - top - rect.height);
      if (left !== overviewInset.left || bottom !== overviewInset.bottom || top !== overviewInset.top) {
        useWorldStore.setState({ overviewInset: { left, bottom, top } });
      }
    };

    fitMap();
    const observer = new ResizeObserver(fitMap);
    observer.observe(frame);
    window.addEventListener("resize", fitMap);
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", fitMap);
    };
  }, [playing]);

  // The entrance is CSS from the first paint. Settings only exist on the client, so the in-app opt-outs land here.
  useEffect(() => {
    if (!stage.current) return;
    if (reducedMotion || lite) stage.current.dataset.motion = "reduce";
    else delete stage.current.dataset.motion;
  }, [reducedMotion, lite, playing]);

  useEffect(() => {
    if (!leaving) return;
    const timer = window.setTimeout(leftHero, heroExitFallbackMs);
    return () => window.clearTimeout(timer);
  }, [leaving]);

  // The page around the overview takes the island's night sea. The clock exists only on the client.
  useEffect(() => {
    if (main.current) main.current.dataset.time = timeOfDay;
  }, [timeOfDay]);

  useEffect(() => {
    if ((!lite && status !== "failed" && status !== "lost") || !dismissed) return;
    if (useWorldStore.getState().arrival === "flight") {
      useWorldStore.getState().resetArrival();
      useUiStore.setState({ heroDismissed: false, heroLeaving: false });
    }
    if (document.activeElement === document.body) main.current?.focus();
  }, [status, dismissed, lite]);

  useEffect(() => {
    if (!showMapButton) return;
    function mapShortcut(event: KeyboardEvent) {
      if (event.defaultPrevented || event.repeat || event.isComposing || event.altKey || event.ctrlKey || event.metaKey) return;
      const { panel, settingsOpen } = useUiStore.getState();
      if (panel || settingsOpen) return;
      const target = event.target;
      if (target instanceof HTMLElement && (target.isContentEditable || target.closest("input, textarea, select"))) return;
      const key = event.key.toLowerCase();
      const world = useWorldStore.getState();
      if (key !== "m" && (key !== "escape" || (world.map !== "up" && world.map !== "open"))) return;
      if (world.toggleMap(reducedMotion)) {
        event.preventDefault();
        mapButton.current?.focus({ preventScroll: true });
      }
    }
    window.addEventListener("keydown", mapShortcut);
    return () => window.removeEventListener("keydown", mapShortcut);
  }, [showMapButton, reducedMotion]);

  function explore(startAt?: LandmarkId) {
    if (lite) {
      main.current?.focus({ preventScroll: true });
      useSettingsStore.getState().setLite(false);
      return;
    }
    if (!useWorldStore.getState().startArrival(reducedMotion, startAt)) return;
    main.current?.focus({ preventScroll: true });
    window.scrollTo(0, 0);
    useUiStore.setState({ heroDismissed: true, heroLeaving: !reducedMotion });
  }

  function choosePin(id: LandmarkId) {
    if (!playing) {
      explore(id);
      return;
    }
    useWorldStore.getState().chooseMapPin(id, reducedMotion);
    main.current?.focus({ preventScroll: true });
  }

  return (
    <main id="main" ref={main} tabIndex={-1} className={styles.main}>
      <div className={styles.world}>{world}</div>
      {playing && !leaving ? <h1 className="mw-sr">{name}&apos;s island</h1> : (
        <div ref={stage} className={styles.stage} data-leaving={leaving || undefined} inert={leaving}>
          <section className={styles.hero} aria-labelledby="hero-title"
            onAnimationEnd={(event) => { if (leaving && event.target === event.currentTarget) leftHero(); }}>
            <div className={styles.card}>
              <HeroSky still={reducedMotion || lite} />
              <h1 id="hero-title">{name}</h1>
              <p className={styles.role}>{role}</p>
              <p className={styles.pitch}>{pitch}</p>
              <div className={styles.actions}>
                {(lite || !note) && (
                  <button type="button" className={styles.explore} disabled={!lite && status !== "ready"} onClick={() => explore()}>
                    {lite ? "Turn off Lite mode" : "Explore the island"}
                  </button>
                )}
                <Link href="/projects" prefetch={false} onClick={openPortfolio}>
                  <PortfolioIcon />
                  View portfolio
                </Link>
              </div>
              {!!links.length && (
                <ul className={styles.socials} aria-label="Find me online">
                  {links.map((link) => (
                    <li key={link.href}><SocialLink {...link} /></li>
                  ))}
                </ul>
              )}
              {note && <p className={styles.note} role="status">{note}</p>}
              <HeroWave />
            </div>
          </section>
          <div className={styles.map} ref={map}>
            {note && <Image className={styles.still} src="/content/island-share.png" alt="" fill sizes="(min-width: 900px) 70vw, 100vw" />}
            {status === "loading" && !lite && <Loader reducedMotion={reducedMotion} />}
          </div>
        </div>
      )}
      <div className={styles.tools} data-motion={playing && reducedMotion ? "reduce" : undefined}>
        {showMapButton && (
          <button type="button" className={styles.mapButton} ref={mapButton} aria-keyshortcuts="M"
            aria-pressed={mapMode === "up" || mapMode === "open"}
            onClick={() => useWorldStore.getState().toggleMap(reducedMotion)}>Map</button>
        )}
        <Settings showTrigger={playing && !leaving} />
      </div>
      {status === "ready" && !lite && (!playing || leaving || mapMode === "open") && (
        <IslandPins mapMode={mapMode === "open"} reducedMotion={reducedMotion} leaving={leaving}
          onExplore={choosePin} />
      )}
      <div className={styles.hud}>{children}</div>
    </main>
  );
}
