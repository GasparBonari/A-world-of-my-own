export interface FrameSummary {
  /** Frames rendered per second over the window. */
  fps: number;
  /** The longest gap between two rendered frames, in ms: the hitch a visitor feels. */
  worstMs: number;
}

/**
 * Collects rendered-frame timestamps (ms) and summarises each window. Frames
 * only count when something rendered, so an idle demand loop reads as idle.
 */
export function createFrameWindow(windowMs = 1000) {
  let start: number | undefined;
  let previous: number | undefined;
  let frames = 0;
  let worstMs = 0;

  return {
    /** Records a rendered frame and returns a summary once the window has elapsed. */
    frame(time: number): FrameSummary | undefined {
      if (previous !== undefined) worstMs = Math.max(worstMs, time - previous);
      previous = time;
      if (start === undefined) {
        start = time;
        return undefined;
      }
      frames++;
      const elapsed = time - start;
      if (elapsed < windowMs) return undefined;
      const summary = { fps: (frames * 1000) / elapsed, worstMs };
      start = time;
      frames = 0;
      worstMs = 0;
      return summary;
    },
    /** Forgets the last frame so a pause doesn't count as one long frame. */
    reset() {
      start = previous = undefined;
      frames = 0;
      worstMs = 0;
    },
  };
}
