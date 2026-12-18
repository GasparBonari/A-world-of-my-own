"use client";

import { useEffect, useRef } from "react";
import { useTimeOfDay } from "../state/settingsStore";
import { pixelArt } from "./pixelArt";
import { mountain, smallCloud, sun, wave, wideCloud } from "./skyArt";
import { Sprite } from "./Sprite";
import styles from "./HeroArt.module.css";

const moon = pixelArt([
  "    #",
  "  ##",
  " ###",
  " ###",
  "####",
  "####",
  "#####",
  "#####",
  " ######",
  " ##########",
  "  ########",
  "    ####",
]);
const star = pixelArt([" # ", "###", " # "]);
const speck = pixelArt(["#"]);
const stars = [[star, "starHigh"], [speck, "starNearMoon"], [speck, "starOverCloud"], [star, "starOverPeak"]] as const;
const briefcase = pixelArt([
  "   ####",
  "   #  #",
  "##########",
  "#   ##   #",
  "##########",
  "#        #",
  "##########",
]);

/**
 * The hero card's skyline: a mountain on the frame's top edge, drifting clouds and the island's sun, which sets
 * into the edge at golden hour and turns to a moon and stars at night.
 */
export function HeroSky({ still }: { still: boolean }) {
  const sky = useRef<HTMLDivElement>(null);
  const timeOfDay = useTimeOfDay();

  // The setting and the clock exist only on the client, so the sky follows them after hydration.
  useEffect(() => {
    if (!sky.current) return;
    sky.current.dataset.time = timeOfDay;
    if (still) sky.current.dataset.motion = "reduce";
    else delete sky.current.dataset.motion;
  }, [timeOfDay, still]);

  return (
    <div ref={sky} className={styles.sky} aria-hidden="true">
      <Sprite art={mountain} className={styles.mountain} />
      <Sprite art={wideCloud} className={styles.wideCloud} />
      <div className={styles.horizon}>
        <Sprite art={sun} className={styles.sun} />
        <Sprite art={moon} className={styles.moon} />
      </div>
      <Sprite art={smallCloud} className={styles.smallCloud} />
      {stars.map(([art, place]) => <Sprite key={place} art={art} className={`${styles.star} ${styles[place]}`} />)}
    </div>
  );
}

/** A breaking wave on the frame's bottom edge. */
export function HeroWave() {
  return <Sprite art={wave} className={styles.wave} />;
}

export function PortfolioIcon() {
  return <Sprite art={briefcase} className={styles.icon} />;
}
