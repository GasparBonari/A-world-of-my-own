import { describe, expect, it } from "vitest";
import { leaveAction, startInteract, startSit, stepAction, type PlayerAction, type Seat } from "./action";
import { poseFps } from "./poseSampler";

const frame = 1 / poseFps;
const origin = { position: { x: 0, y: 0.5, z: 0 }, facing: 0 };
const seat: Seat = {
  seat: { position: { x: 1, y: 0.5, z: 0 }, facing: -Math.PI / 2 },
  stand: { position: { x: 1.8, y: 0.5, z: 0.3 }, facing: -Math.PI / 2 },
};

function run(action: PlayerAction, frames: number, reducedMotion = false) {
  let current: PlayerAction | null = action;
  const steps = [];
  for (let index = 0; index < frames && current; index++) {
    const step = stepAction(current, frame, reducedMotion);
    steps.push(step);
    current = step.action;
  }
  return steps;
}

describe("player actions", () => {
  it("turns toward the object, opens once on the touch frame, then returns control", () => {
    const steps = run(startInteract(origin, { x: 1, z: 0 }), 20);
    expect(steps[0].state).toBe("interact");
    expect(steps[0].placement.facing).toBeCloseTo(Math.PI / 3);
    expect(steps[2].placement.facing).toBeCloseTo(Math.PI / 2);
    expect(steps.findIndex(({ opens }) => opens)).toBe(4);
    expect(steps.filter(({ opens }) => opens)).toHaveLength(1);
    expect(steps.at(-1)).toMatchObject({ action: null, state: "idle" });
    expect(steps).toHaveLength(10);
  });

  it("only lets the player walk away from a reach after its panel opened", () => {
    const reaching = startInteract(origin, { x: 0, z: 1 });
    expect(leaveAction(reaching)).toBe(reaching);
    expect(leaveAction({ ...reaching, pendingOpen: false })).toBeNull();
  });

  it("crouches in place, hops onto the seat, then types and opens the section", () => {
    // Step n samples frame n + 1; frame 0 is the pose at the moment the action starts.
    const steps = run(startSit(seat.stand, seat), 14);
    expect(steps[1].placement.position).toEqual(seat.stand.position);
    expect(steps[3].placement.position.x).toBeGreaterThan(seat.seat.position.x);
    expect(steps[3].placement.position.x).toBeLessThan(seat.stand.position.x);
    expect(steps[4].placement).toEqual(seat.seat);
    const states = steps.map(({ state }) => state);
    expect(states.slice(5, 8)).toEqual(["sit", "sit", "type"]);
    // Typing restarts its clock on step 7, so its frame 3 arrives three steps later.
    expect(steps.findIndex(({ opens }) => opens)).toBe(10);
    expect(steps.at(-1)?.action).toMatchObject({ kind: "type", pendingOpen: false });
  });

  it("stands back up to the stand point, reversing a sit already under way", () => {
    const seated = run(startSit(seat.stand, seat), 10).at(-1)?.action;
    if (!seated) throw new Error("Expected the player to be seated.");
    const standing = leaveAction(seated);
    expect(standing).toMatchObject({ kind: "stand", time: 0 });
    const steps = run(standing ?? seated, 20);
    expect(steps[1].placement).toEqual(seat.seat);
    expect(steps.at(-1)).toMatchObject({ action: null, state: "idle", placement: seat.stand });
    expect(steps).toHaveLength(8);

    // Leaving on sit frame 3 continues from the mirrored stand frame 4 of 0–7.
    const halfway = { ...startSit(seat.stand, seat), time: 3.5 * frame };
    expect(leaveAction(halfway)?.time).toBeCloseTo(4 * frame);
  });

  it("cuts straight to the result with reduced motion", () => {
    const [reach] = run(startInteract(origin, { x: -1, z: 0 }), 1, true);
    expect(reach).toMatchObject({ action: null, state: "idle", opens: true });
    expect(reach.placement.facing).toBeCloseTo(-Math.PI / 2);

    const [sitting] = run(startSit(seat.stand, seat), 1, true);
    expect(sitting).toMatchObject({ state: "type", opens: true, placement: seat.seat });
    const typing = sitting.action;
    if (!typing) throw new Error("Expected the player to be seated.");
    expect(stepAction(typing, 1, true).action?.time).toBe(0);
    const standing = leaveAction(typing);
    expect(standing && stepAction(standing, 0, true)).toMatchObject({ action: null, placement: seat.stand });
  });
});
