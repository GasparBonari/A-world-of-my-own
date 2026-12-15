import { describe, expect, it } from "vitest";
import { initialScore, scoreRun } from "../../games/core/scoring";
import { startRide, stepRide, type Ride } from "../../games/surf/riding";
import { finishWave, scoreWave, startWave, wavePoints } from "../../games/surf/scoring";
import { startSurfer, stepSurfer, wipeoutDuration, type Surfer, type SurfWater } from "../../games/surf/water";
import { bakeHeightField } from "../terrain/heightField";
import { islandDef } from "../terrain/islandDef";
import { createSurfBreak, surfWaves } from "./surfBreak";

const def = islandDef.surf;
const ground = bakeHeightField(islandDef).surfaceHeightAt;
const sea = createSurfBreak(def, ground);
const wave = surfWaves(def, 64).find((wave) => wave.set)!;
const dt = 1 / 60;

function setup(side: Ride["side"], rate = 1) {
  let time = wave.start + (def.spawn - 156.2) / def.speed;
  const water: SurfWater = {
    ground, bounds: def.area, lineup: def.lineup, peakX: def.peak[0], walk: (from) => from,
    sea: (x, z) => sea.sample(time, x, z),
    setCrests: (x, z) => sea.setCrests(time, x, z),
    waveSpeed: () => def.speed * rate,
    waveRate: () => rate,
  };
  let surfer: Surfer = { ...startSurfer({ x: -3.4, y: 0, z: 153.2 }, Math.PI), mode: "sit", inLineup: true, wet: true };
  for (let frame = 0; frame < 720 && !surfer.ride; frame++) {
    time += dt * rate;
    surfer = stepSurfer(surfer, { paddle: true, pop: surfer.cue === "pop", steer: surfer.takeoff ? side : 0 }, water, dt);
  }
  expect(surfer.mode).toBe("ride");
  return {
    water,
    read: () => surfer,
    advance(paddle = false, steer = 0, frames = 1) {
      for (let frame = 0; frame < frames; frame++) {
        time += dt * rate;
        surfer = stepSurfer(surfer, { paddle, steer }, water, dt);
      }
      return surfer;
    },
    crest: () => water.setCrests(surfer.x, surfer.z).find((crest) => crest.start === wave.start)!,
  };
}

describe("riding the island's peeling wave", () => {
  it("drops and turns across the face in the chosen direction", () => {
    const game = setup(1);
    const start = game.read();
    const bottomTurn = game.advance(false, 0, 60);
    expect(bottomTurn.x).toBeGreaterThan(start.x + 2.5);
    expect(bottomTurn.y).toBeLessThan(start.y);
    expect(bottomTurn.ride?.line).toBeGreaterThan(start.ride!.line);
    expect(Math.sin(bottomTurn.heading)).toBeGreaterThan(0.7);
    const turnedBack = game.advance(true, -1, 45);
    expect(turnedBack.ride?.side).toBe(-1);
    expect(turnedBack.ride?.across).toBeLessThan(0);
  });

  it("climbs higher on a pump, then gains speed when the board drops", () => {
    const game = setup(1);
    const low = game.advance(false, 0, 52);
    const high = game.advance(true, 0, 56);
    expect(high.ride?.line).toBeLessThan(low.ride!.line - 0.3);
    expect(high.y).toBeGreaterThan(low.y + 0.5);
    const dropped = game.advance(false, 0, 42);
    expect(dropped.ride?.line).toBeGreaterThan(high.ride!.line + 0.25);
    expect(dropped.speed).toBeGreaterThan(high.speed + 1);
    expect(dropped.ride?.waveStart).toBe(wave.start);
  });

  it("outruns the short left with pumps and gets caught by the same peel while coasting", () => {
    const coasting = setup(-1);
    const pumped = setup(-1);
    for (let frame = 0; frame < 600 && coasting.read().ride; frame++) coasting.advance();
    for (let frame = 0; frame < 600 && pumped.read().ride; frame++) pumped.advance(frame % 108 > 52);
    expect(coasting.read()).toMatchObject({ mode: "wipeout", fall: "whitewater", lastBore: wave.start, ride: null });
    // The pumped board stays ahead of the peel until it runs out onto the shoulder.
    expect(pumped.read()).toMatchObject({ mode: "paddle", fall: null, ride: null });
    const recovered = coasting.advance(false, 0, Math.ceil(wipeoutDuration / dt));
    expect(recovered.mode).toBe("paddle");
  });

  it("rebounds a cutback off the curl's foam and carries on along the wave", () => {
    const game = setup(1);
    for (let frame = 0; frame < 120; frame++) game.advance(frame % 108 > 52, 1);
    let surfer = game.read();
    for (let frame = 0; frame < 180 && surfer.mode === "ride" && !surfer.ride?.rebound; frame++) surfer = game.advance(false, -1);
    expect(surfer.mode).toBe("ride");
    expect(surfer.ride?.rebound).toBeGreaterThan(0);
    expect(surfer.ride?.across).toBeGreaterThan(0);
    // The rebound carries the board away from the section even while the cutback is still held.
    expect(game.advance(false, -1, 20).ride?.across).toBeGreaterThan(0);
    expect(game.advance(true, 1, 60)).toMatchObject({ mode: "ride", fall: null });
  });

  it("glides off the long right's shoulder and paddles away prone", () => {
    const game = setup(1);
    const started = game.read();
    for (let frame = 0; frame < 660 && game.read().ride; frame++) game.advance(frame % 108 > 52);
    const ended = game.read();
    expect(ended.x - started.x).toBeGreaterThan(40);
    expect(ended).toMatchObject({ mode: "paddle", ride: null, fall: null });
    const paddled = game.advance(true, 0, 60);
    expect(Math.hypot(paddled.x - ended.x, paddled.z - ended.z)).toBeGreaterThan(0.8);
  });

  it("finishes the glide in the shallows even when the previous crest is still in range", () => {
    const game = setup(1);
    const surfer = game.read();
    const crest = game.crest();
    const ride = startRide(crest, surfer, surfer.heading, 1, def.speed);
    expect(stepRide(ride, surfer, 0, false, { ...game.water, ground: () => -0.9 }, dt)).toEqual({ end: "shallows" });
    expect(stepSurfer(surfer, { paddle: false, steer: 0 }, { ...game.water, ground: () => -0.9 }, dt))
      .toMatchObject({ mode: "paddle", ride: null });
  });

  it("keeps the ride in step with the slower break under reduced motion", () => {
    const game = setup(1, 0.2);
    const slow = game.advance(true, 0, 100);
    expect(slow.mode).toBe("ride");
    expect(slow.ride?.waveStart).toBe(wave.start);
    expect(game.crest().z - slow.z).toBeCloseTo(slow.ride!.line * game.crest().faceWidth);
    expect(slow.ride?.across).toBeGreaterThan(1.5);
  });
});

describe("scoring a ride on the island's wave", () => {
  /** Plays inputs frame by frame, scoring like the game loop until the ride ends. */
  function scoreRide(side: Ride["side"], input: (frame: number) => { paddle: boolean; steer: number }) {
    const game = setup(side);
    let progress = startWave(game.read().ride!);
    let score = initialScore;
    const tricks: number[] = [];
    let seconds = 0;
    for (let frame = 0; frame < 900; frame++) {
      const before = game.read();
      const { paddle, steer } = input(frame);
      const after = game.advance(paddle, steer);
      const events = after.ride
        ? scoreWave(progress, { ride: after.ride, x: after.x, metres: Math.hypot(after.x - before.x, after.z - before.z), seconds: dt },
          def.peak[0])
        : { progress, events: finishWave(progress) };
      progress = events.progress;
      for (const event of events.events) {
        if (event.type === "trick") tricks.push(event.points);
        score = scoreRun(score, event);
      }
      if (!after.ride) return { score, tricks, seconds, end: after.mode };
      seconds += dt;
    }
    throw new Error("The ride never ended");
  }

  it("rewards pumping down the long right with top turns over coasting it", () => {
    const pumped = scoreRide(1, (frame) => ({ paddle: frame % 108 > 52, steer: 0 }));
    const coasted = scoreRide(1, () => ({ paddle: false, steer: 0 }));
    expect(pumped.tricks.filter((points) => points === wavePoints.topTurn).length).toBeGreaterThanOrEqual(2);
    expect(pumped.score.points).toBeGreaterThan(coasted.score.points + 100);
    expect(coasted.tricks).toEqual([]);
  });

  it("scores a cutback back toward the breaking section on the right", () => {
    const carved = scoreRide(1, (frame) => ({ paddle: false, steer: frame >= 70 && frame < 110 ? -1 : frame >= 110 && frame < 150 ? 1 : 0 }));
    expect(carved.tricks).toContain(wavePoints.cutback);
    expect(carved.score.points).toBeGreaterThan(wavePoints.cutback);
  });
});
