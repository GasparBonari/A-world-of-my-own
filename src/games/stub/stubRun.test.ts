import { describe, expect, it } from "vitest";
import { hopAt, markPoints, startStubRun, stepStubRun, stubSlope, trickPoints, type StubControls } from "./stubRun";

const coast: StubControls = { left: false, right: false, brake: false, jump: false, trick: false };

function ride(controls: Partial<StubControls>, seconds: number, run = startStubRun()) {
  const events = [];
  let finished = false;
  for (let time = 0; time < seconds && !finished; time += 1 / 60) {
    const step = stepStubRun(run, { ...coast, ...controls }, 1 / 60);
    run = step.run;
    events.push(...step.events);
    finished = step.finished;
  }
  return { run, events, finished };
}

describe("stepStubRun", () => {
  it("reaches the finish in a short run and pays every distance mark once", () => {
    const { run, events, finished } = ride({}, 30);
    expect(finished).toBe(true);
    expect(run.distance).toBe(stubSlope.length);
    const points = events.reduce((sum, event) => sum + (event.type === "points" ? event.points : 0), 0);
    expect(points).toBe(stubSlope.length / 10 * markPoints);
    expect(ride({}, 12).finished).toBe(false);
  });

  it("keeps steering on the slope", () => {
    expect(ride({ left: true }, 10).run.lateral).toBe(-stubSlope.halfWidth);
    expect(ride({ right: true }, 10).run.lateral).toBe(stubSlope.halfWidth);
    expect(ride({ left: true, right: true }, 1).run.lateral).toBe(0);
  });

  it("slows to a crawl while braking and breaks the combo", () => {
    const fast = ride({}, 5).run;
    const step = stepStubRun(fast, { ...coast, brake: true }, 0.1);
    expect(step.run.speed).toBeLessThan(fast.speed);
    expect(step.events).toContainEqual({ type: "breakCombo" });
    expect(ride({ brake: true }, 3, fast).run.speed).toBe(2);
  });

  it("scores a trick only in the air, and lands after the hop", () => {
    const grounded = ride({}, 1).run;
    expect(stepStubRun(grounded, { ...coast, trick: true }, 1 / 60).events).not.toContainEqual(expect.objectContaining({ type: "trick" }));
    const airborne = stepStubRun(grounded, { ...coast, jump: true }, 1 / 60).run;
    expect(hopAt(airborne.air)).toBe(0);
    const trick = stepStubRun(airborne, { ...coast, trick: true }, 1 / 60);
    expect(trick.events).toContainEqual({ type: "trick", points: trickPoints });
    expect(hopAt(trick.run.air)).toBeGreaterThan(0);
    expect(ride({}, 1, airborne).run.air).toBe(0);
  });

  it("ignores negative, missing and huge time steps", () => {
    const run = ride({}, 2).run;
    expect(stepStubRun(run, coast, -1).run).toEqual(run);
    expect(stepStubRun(run, coast, Number.NaN).run).toEqual(run);
    expect(stepStubRun(run, coast, 10).run.distance).toBeCloseTo(run.distance + (run.speed + 0.3) * 0.1, 5);
  });
});
