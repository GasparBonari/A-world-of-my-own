"use client";

import { useEffect, useRef, type CSSProperties } from "react";
import { useTimeOfDay } from "../state/settingsStore";
import { pixelArt, type PixelArt } from "./pixelArt";
import styles from "./HeroArt.module.css";

// "#" is the line colour; "o" is the hero's ocean, so a shape hides the frame line behind it.
const mountain = pixelArt([
  "                               ##",
  "                              ####",
  "                             ######",
  "                            ########",
  "                           ##########",
  "                          ############",
  "                         #o###o###o##o##",
  "                        #ooo#ooo#ooo#ooo##",
  "                ##     #oooooooooooooooooo##      ###",
  "              ##oo#   #oooooooooooo#oo#ooooo##  ##ooo##",
  "            ##ooooo# #oooooooooooooo#oo#oooooo##ooooooo##",
  "          ##oooooooo#oooooooooooooooo#oo##ooooooooooooooo##",
  "        ##oooooooooooooooooooooooooooooooo#oooooooooooooooo##",
  "      ##ooooooooooooooooooooooooooooooooooo#ooooooooooooooooo##",
  "    ##ooooooooooooooooooooooooooooooooooooooooooooooooooooooooo##",
  "  ##ooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooo##",
  "##ooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooo##",
]);
const wideCloud = pixelArt([
  "       ####",
  "    ###oooo##",
  "   #ooooooooo#  ##",
  " ##oooooooooo###oo##",
  "#oooooooooooooooooo##",
  "######################",
]);
const smallCloud = pixelArt([
  "     ###",
  "   ##ooo##",
  " ##ooooooo###",
  "##############",
]);
const sun = pixelArt([
  "    ####",
  "  ########",
  " ##########",
  " ##########",
  "############",
  "############",
  "############",
  "############",
  " ##########",
  " ##########",
  "  ########",
  "    ####",
]);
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
const wave = pixelArt([
  "           #######",
  "        ###########",
  "      #######   ####",
  "     #####        ###",
  "    #####          ##",
  "   #####         # ##",
  "  ######          ##",
  " #######",
  "########               ##",
  "#########           ###  ##",
  "###############################",
]);
const briefcase = pixelArt([
  "   ####",
  "   #  #",
  "##########",
  "#   ##   #",
  "##########",
  "#        #",
  "##########",
]);

/** Pixel art at `--px` CSS pixels a pixel (HeroArt.module.css), a whole number like the island's own pixels. */
function Sprite({ art, className }: { art: PixelArt; className?: string }) {
  return (
    <svg className={`${styles.sprite} ${className ?? ""}`} viewBox={`0 0 ${art.width} ${art.height}`}
      style={{ "--w": art.width, "--h": art.height } as CSSProperties}
      shapeRendering="crispEdges" aria-hidden="true" focusable="false">
      {Object.entries(art.paths).map(([ink, d]) => <path key={ink} d={d} data-ink={ink === "o" ? "fill" : "line"} />)}
    </svg>
  );
}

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
