/** Development screenshots can start the sea at a moment of the sets with `?surf=<seconds>`. */
function initialSurfTime() {
  if (process.env.NODE_ENV !== "development" || typeof window === "undefined") return 0;
  return Number(new URLSearchParams(window.location.search).get("surf")) || 0;
}

/** One clock per island or lab preview, advanced by its ocean before the surfer samples it. */
export function createSeaClock() {
  let time = initialSurfTime();
  let rate = 1;
  return {
    read: () => time,
    rate: () => rate,
    advance(delta: number, reducedMotion: boolean) {
      rate = reducedMotion ? 0.2 : 1;
      time += Math.min(delta, 0.05) * rate;
      return time;
    },
  };
}
