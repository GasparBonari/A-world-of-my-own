import { damp3 } from "maath/easing";
import type { Vector3 } from "three";
import type { PlayerState } from "../../state/playerStore";

const smoothTime = 0.25;
// Keep the lead shorter than half the damping time so the focus settles behind a moving target.
const lookAheadTime = 0.1;

export function dampPlayerFocus(
  focus: Vector3,
  { position, velocity }: Pick<PlayerState, "position" | "velocity">,
  delta: number,
  reducedMotion: boolean,
) {
  if (delta <= 0) return;
  const lead = reducedMotion ? 0 : lookAheadTime;
  damp3(focus, [
    position.x + velocity.x * lead,
    position.y,
    position.z + velocity.z * lead,
  ], smoothTime, Math.min(delta, 0.1));
}
