import { describe, expect, it } from "vitest";
import { createFrameWindow } from "./frameStats";

describe("createFrameWindow", () => {
  it("reports frames per second and the longest frame once per window", () => {
    const window = createFrameWindow(1000);
    // 20 fps from 0 to 1000 ms, with one 150 ms hitch after 450 ms.
    const times = [0, 50, 100, 150, 200, 250, 300, 350, 400, 450, 600, 650, 700, 750, 800, 850, 900, 950, 1000];
    const summaries = times.map((time) => window.frame(time)).filter(Boolean);
    expect(summaries).toEqual([{ fps: 18, worstMs: 150 }]);
  });

  it("doesn't count a pause after reset as a long frame", () => {
    const window = createFrameWindow(1000);
    for (let time = 0; time <= 500; time += 16) window.frame(time);
    window.reset();
    let summary;
    for (let time = 10_000; !summary; time += 16) summary = window.frame(time);
    expect(summary.worstMs).toBe(16);
    expect(Math.round(summary.fps)).toBe(63);
  });
});
