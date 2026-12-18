import type { CSSProperties } from "react";
import type { PixelArt } from "./pixelArt";
import styles from "./Sprite.module.css";

/**
 * Pixel art at `--px` CSS pixels a pixel, a whole number like the island's own pixels. No hooks, so server pages and
 * client components share it. The "o" ink is marked as fill and every other ink as line, for the caller's CSS.
 */
export function Sprite({ art, className }: { art: PixelArt; className?: string }) {
  return (
    <svg className={`${styles.sprite} ${className ?? ""}`} viewBox={`0 0 ${art.width} ${art.height}`}
      style={{ "--w": art.width, "--h": art.height } as CSSProperties}
      shapeRendering="crispEdges" aria-hidden="true" focusable="false">
      {Object.entries(art.paths).map(([ink, d]) => <path key={ink} d={d} data-ink={ink === "o" ? "fill" : "line"} />)}
    </svg>
  );
}
