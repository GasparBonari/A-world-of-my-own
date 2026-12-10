/** The soundscape's pure parts (7d.10): how loud the sea and wind are where the player stands, and how they move. */
const unit = (value: number) => Math.min(1, Math.max(0, value));

/** The sea is loudest on the shore and fades up the island; the wind rises toward the summit. */
export function ambienceLevels(height: number) {
  return { waves: 0.15 + 0.85 * unit(1 - (height - 2) / 28), wind: 0.2 + 0.8 * unit((height - 6) / 50) };
}

/** Each wave swells and breaks; two unrelated periods vary the sets. */
export function waveSwell(time: number) {
  const wave = 0.5 - 0.5 * Math.cos(2 * Math.PI * time / 7.3);
  const set = 0.5 - 0.5 * Math.cos(2 * Math.PI * time / 11.9);
  return wave * wave * (0.55 + 0.45 * set);
}

/** Slow gusts between 0 and 1. */
export function windGust(time: number) {
  return 0.5 + 0.3 * Math.sin(time * 0.83) + 0.2 * Math.sin(time * 0.37 + 1.3);
}
