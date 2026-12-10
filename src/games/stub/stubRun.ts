import type { ScoreEvent } from "../core/scoring";

/**
 * A straight run down a plain slope that lets the host (8.3) be played end to
 * end before the snowboard course exists (8.5, 8.6). Downhill is −Z, and the
 * surface rises `grade` metres per metre toward +Z.
 */
export const stubSlope = { length: 120, halfWidth: 8, grade: 0.18 } as const;

const cruiseSpeed = 9;
const brakeSpeed = 2;
const acceleration = 3;
const braking = 9;
const steerSpeed = 5;
const hopSeconds = 0.6;
const hopHeight = 0.6;
const markEvery = 10;
export const markPoints = 10;
export const trickPoints = 25;

export type StubRun = { distance: number; lateral: number; speed: number; air: number };
export type StubControls = { left: boolean; right: boolean; brake: boolean; jump: boolean; trick: boolean };

export const startStubRun = (): StubRun => ({ distance: 0, lateral: 0, speed: 0, air: 0 });

export function stepStubRun(run: StubRun, controls: StubControls, seconds: number) {
  const delta = Number.isFinite(seconds) ? Math.min(Math.max(seconds, 0), 0.1) : 0;
  const target = controls.brake ? brakeSpeed : cruiseSpeed;
  const change = (run.speed > target ? braking : acceleration) * delta;
  const speed = run.speed < target ? Math.min(target, run.speed + change) : Math.max(target, run.speed - change);
  const steer = Number(controls.right) - Number(controls.left);
  const lateral = Math.min(stubSlope.halfWidth, Math.max(-stubSlope.halfWidth, run.lateral + steer * steerSpeed * delta));
  const distance = Math.min(stubSlope.length, run.distance + speed * delta);
  const events: ScoreEvent[] = [];
  // A trick only counts in the air, so Jump then Trick builds a combo and braking breaks it.
  if (controls.trick && run.air > 0) events.push({ type: "trick", points: trickPoints });
  if (controls.brake) events.push({ type: "breakCombo" });
  const marks = Math.floor(distance / markEvery) - Math.floor(run.distance / markEvery);
  if (marks > 0) events.push({ type: "points", points: marks * markPoints });
  const air = controls.jump && run.air === 0 ? hopSeconds : Math.max(0, run.air - delta);
  return { run: { distance, lateral, speed, air }, events, finished: distance >= stubSlope.length };
}

export function hopAt(air: number) {
  const t = air / hopSeconds;
  return air > 0 ? 4 * hopHeight * t * (1 - t) : 0;
}
