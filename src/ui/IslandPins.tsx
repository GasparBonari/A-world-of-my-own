"use client";

import { useEffect, useState } from "react";
import { useInteractionStore } from "../state/interactionStore";
import type { LandmarkId } from "../state/worldStore";
import styles from "./IslandPins.module.css";

// Pixel icons, one string per row, drawn at a whole number of CSS pixels per icon pixel.
const places: Record<LandmarkId, { name: string; line: string; icon: readonly string[] }> = {
  cabin: {
    name: "The cabin",
    line: "About, projects & CV",
    icon: [".....X...", "..X..XX..", ".X..X..X.", "X...X...X", ".X..X..X.", "..XX..X..", "...X....."],
  },
  beach: {
    name: "The beach",
    line: "Surfboards, palms and the sea",
    icon: [".XX...XX.", "X..X.X..X", "....X....", ".XX...XX.", "X..X.X..X", "....X...."],
  },
  campsite: {
    name: "The campsite",
    line: "Van, tent and campfire",
    icon: ["....X....", "...XXX...", "..XXXXX..", "..XX.XX..", ".XX...XX.", "XXX...XXX"],
  },
  lift: {
    name: "The ski lift",
    line: "Up the snowy peak",
    icon: ["...X.....", "..XXX....", "..XXX.X..", ".XXXXXXX.", ".XXXXXXX.", "XXXXXXXXX"],
  },
  lighthouse: {
    name: "The lighthouse",
    line: "A lookout on the east headland",
    icon: ["...X...", "..XXX..", ".XXXXX.", "..X.X..", "..XXX..", "..XXX..", ".XXXXX.", ".XXXXX."],
  },
};

const activities = {
  beach: { name: "surfing", line: "Pick up the shortboard to go surfing" },
  lift: { name: "snowboarding", line: "Snowboarding starts here" },
} as const;

function Icon({ rows }: { rows: readonly string[] }) {
  const width = rows[0].length;
  const path = rows.flatMap((row, y) => [...row].map((cell, x) => cell === "X" ? `M${x} ${y}h1v1H${x}z` : "")).join("");
  return (
    <svg className={styles.icon} viewBox={`0 0 ${width} ${rows.length}`} shapeRendering="crispEdges" aria-hidden="true"
      style={{ ["--w" as string]: width, ["--h" as string]: rows.length }}>
      <path d={path} />
    </svg>
  );
}

/**
 * Pins over the landmarks in the overview (7d.1, D103). Each one starts Explore from its place. Mouse and keyboard
 * explore on the first click; touch shows the card on the first tap and explores on the second.
 */
export function IslandPins({ mapMode, reducedMotion, leaving = false, onExplore }: {
  mapMode: boolean;
  reducedMotion: boolean;
  /** Explore has started: the world clears the pins with the flight, so they leave from where they last stood. */
  leaving?: boolean;
  onExplore: (startAt: LandmarkId) => void;
}) {
  const live = useInteractionStore((state) => state.pins);
  const [last, setLast] = useState(live);
  if (live && live !== last) setLast(live);
  const pins = live ?? (leaving ? last : null);
  const [selected, setSelected] = useState<LandmarkId | null>(null);
  const [touch, setTouch] = useState(false);

  useEffect(() => {
    if (!selected) return;
    const clear = (event: PointerEvent) => {
      if (!(event.target instanceof Element && event.target.closest("[data-mw='pin']"))) setSelected(null);
    };
    document.addEventListener("pointerdown", clear);
    return () => document.removeEventListener("pointerdown", clear);
  }, [selected]);

  if (!pins) return null;
  const action = mapMode ? "Travel here" : "Explore from here";
  return (
    <ul className={styles.layer} aria-label={mapMode ? "Island destinations" : "Explore from a place"} data-reduced-motion={reducedMotion}
      data-leaving={leaving || undefined} style={{ ["--count" as string]: pins.length }}>
      {pins.map(({ id, x, y }, index) => {
        const { name, line, icon } = places[id];
        const activity = mapMode && (id === "beach" || id === "lift") ? activities[id] : undefined;
        return (
          <li key={id} className={styles.pin} style={{ left: `${x}%`, top: `${y}%`, ["--order" as string]: index }}>
            <button
              type="button"
              data-mw="pin"
              data-side={x > 62 ? "left" : "right"}
              aria-label={activity ? `${name}, ${activity.name}` : name}
              aria-describedby={`pin-${id}`}
              aria-expanded={touch ? selected === id : undefined}
              onPointerDown={(event) => setTouch(event.pointerType === "touch")}
              onClick={(event) => {
                if (event.detail > 0 && touch && selected !== id) setSelected(id);
                else onExplore(id);
              }}
            >
              <span className={styles.badge}><Icon rows={icon} /></span>
              <svg className={styles.tail} viewBox="0 0 8 4" shapeRendering="crispEdges" aria-hidden="true">
                <path className={styles.edge} d="M0 0h8v1H0zM1 1h6v1H1zM2 2h4v1H2zM3 3h2v1H3z" />
                <path className={styles.fill} d="M2 0h4v1H2zM3 1h2v1H3z" />
              </svg>
              <span className={styles.card}>
                <span className={styles.name}>{name}</span>
                <span id={`pin-${id}`} className={styles.line}>
                  {activity?.line ?? line}<span className="mw-sr">. {action}.</span>
                </span>
                <span className={styles.go} aria-hidden="true">
                  {touch ? (mapMode ? "Tap again to travel" : "Tap again to explore") : action}
                </span>
              </span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}
