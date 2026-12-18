/** Pixel art for HTML ornaments: one SVG path per ink, in whole-pixel units. */
export type PixelArt = { width: number; height: number; paths: Record<string, string> };

/**
 * Turns rows of characters into SVG paths: every character but a space is an ink, and each run of one ink in a
 * row becomes a 1-unit-tall rectangle. Drawn at an integer scale with crisp edges, it keeps the island's pixels.
 */
export function pixelArt(rows: readonly string[]): PixelArt {
  const paths: Record<string, string> = {};
  rows.forEach((row, y) => {
    for (let x = 0; x < row.length;) {
      const ink = row[x];
      let end = x + 1;
      while (row[end] === ink) end++;
      if (ink !== " ") paths[ink] = `${paths[ink] ?? ""}M${x} ${y}h${end - x}v1h${x - end}z`;
      x = end;
    }
  });
  return { width: Math.max(0, ...rows.map((row) => row.length)), height: rows.length, paths };
}
