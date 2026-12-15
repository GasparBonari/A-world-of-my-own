import { describe, expect, it } from "vitest";
import { initialScore, scoreRun, type RunScore, type ScoreEvent } from "../core/scoring";
import type { Ride } from "./riding";
import { comboWindow, finishWave, scoreWave, startWave, wavePoints, type WaveProgress } from "./scoring";

const peakX = 0;
const cruising: Ride = { waveStart: 1, side: 1, line: 0.5, lineSpeed: 0, speed: 4, across: 4, pocket: 0, rebound: 0, foam: 0 };

/** Rides a list of per-step ride states at 60 steps a second, 10 cm apart, and totals them as the session would. */
function ride(steps: Partial<Ride>[], x = 10) {
  let progress: WaveProgress = startWave({ ...cruising, ...steps[0] });
  let score: RunScore = initialScore;
  const events: ScoreEvent[] = [];
  for (const step of steps) {
    const result = scoreWave(progress, { ride: { ...cruising, ...step }, x, metres: 0.1, seconds: 1 / 60 }, peakX);
    progress = result.progress;
    events.push(...result.events);
  }
  events.push(...finishWave(progress));
  for (const event of events) score = scoreRun(score, event);
  return { events, score, progress };
}

const hold = (frames: number, state: Partial<Ride>) => Array.from({ length: frames }, () => state);

describe("wave scoring", () => {
  it("scores ride length at cruising speed and awards it once, as the wave ends", () => {
    const { events, score } = ride(hold(300, {}));
    expect(events).toEqual([{ type: "points", points: Math.round(300 * 0.1 * wavePoints.metre) }]);
    expect(score.points).toBe(60);
  });

  it("adds speed above cruising and time beside the breaking section", () => {
    const base = ride(hold(120, {})).score.points;
    const fast = ride(hold(120, { speed: 7 })).score.points;
    const pocket = ride(hold(120, { pocket: 1 })).score.points;
    expect(fast - base).toBe(2 * 3 * wavePoints.speed);
    expect(pocket - base).toBe(2 * wavePoints.pocket);
    expect(ride(hold(120, { pocket: 0.3 })).score.points).toBe(base);
  });

  it("counts a cutback toward the breaking section and a turn back away from it as combo tricks", () => {
    // Right of the peak the breaking section trails toward −X.
    const { events, score } = ride([...hold(30, { across: 4 }), ...hold(30, { across: -4 }), ...hold(30, { across: 4 })]);
    const tricks = events.filter((event) => event.type === "trick");
    expect(tricks).toEqual([{ type: "trick", points: wavePoints.cutback }, { type: "trick", points: wavePoints.turn }]);
    expect(score.combo).toBe(2);
    expect(score.points).toBe(9 * wavePoints.metre + wavePoints.cutback + 2 * wavePoints.turn);
  });

  it("reads the breaking section from the side of the peak the board is on", () => {
    // Left of the peak the board runs toward −X and the breaking section trails toward +X.
    const left = ride([...hold(30, { across: -4 }), ...hold(30, { across: 4 }), ...hold(30, { across: -4 })], -10);
    expect(left.events.filter((event) => event.type === "trick"))
      .toEqual([{ type: "trick", points: wavePoints.cutback }, { type: "trick", points: wavePoints.turn }]);
  });

  it("scores a top turn after each bottom turn, but not a slow climb or a wobble through the middle", () => {
    const pump = [...hold(20, { line: 0.75 }), ...hold(20, { line: 0.3 })];
    expect(ride([...pump, ...pump]).events.filter((event) => event.type === "trick"))
      .toEqual([{ type: "trick", points: wavePoints.topTurn }, { type: "trick", points: wavePoints.topTurn }]);
    expect(ride([...hold(20, { line: 0.75 }), ...hold(20, { line: 0.3, speed: 2 })]).score.combo).toBe(0);
    expect(ride([...hold(20, { line: 0.55 }), ...hold(20, { line: 0.45 })]).score.combo).toBe(0);
  });

  it("ignores the first commitment across the face, a stall and jitter around zero", () => {
    expect(ride([...hold(10, { across: 0 }), ...hold(30, { across: 4 })]).score.combo).toBe(0);
    expect(ride([...hold(30, { across: 4 }), ...hold(30, { across: -4, speed: 2 })]).score.combo).toBe(0);
    expect(ride([...hold(30, { across: 4 }), ...hold(5, { across: -1 }), ...hold(30, { across: 4 })]).score.combo).toBe(0);
  });

  it("breaks the combo after a stretch without a turn, keeping the points", () => {
    const frames = Math.ceil(comboWindow * 60) + 1;
    const { events, score } = ride([...hold(20, { across: 4 }), ...hold(20, { across: -4 }), ...hold(frames, { across: -4 })]);
    expect(events.filter((event) => event.type === "breakCombo")).toHaveLength(1);
    expect(score.combo).toBe(0);
    expect(score.points).toBeGreaterThan(wavePoints.cutback);
  });

  it("keeps the score the same in slower wave time and ignores invalid steps", () => {
    const step = { ride: { ...cruising, pocket: 1 }, x: 10, metres: 0.1, seconds: 1 / 60 };
    const start = startWave(cruising);
    const pending = scoreWave(start, step, peakX).progress.pending;
    expect(scoreWave(start, { ...step, seconds: NaN, metres: -1 }, peakX).progress.pending).toBe(0);
    expect(pending).toBeCloseTo(0.2 + wavePoints.pocket / 60);
    expect(finishWave(startWave(cruising))).toEqual([]);
  });
});
