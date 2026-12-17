import type { ScoreEvent } from "../core/scoring";
import { sampleCourse, type CourseFeature, type SnowboardCourse } from "./course";
import type { RidingState } from "./riding";

export const pickupHeight = 0.85;

const gatePoints = 40;
const pickupPoints = 25;
const rotationSpeed = 2.5;
const minimumGrab = 0.15;

type Trick = { kind: "spin"; direction: number; turns: number }
  | { kind: "grab"; heldSeconds: number; released: boolean };
type Air = { seconds: number; trick: Trick | null };
type TrickInput = { steer: number; pressed: boolean; held: boolean };

export type RunProgress = { air: Air | null; collected: ReadonlySet<CourseFeature> };

export function startProgress(): RunProgress {
  return { air: null, collected: new Set() };
}

/** The painted lane leads past the inner side of a gate rather than through its panel. */
export function gateLane(course: SnowboardCourse, gate: CourseFeature): [number, number] {
  const inward = Math.sign(sampleCourse(course, gate.distance).x - gate.x);
  const near = gate.x + inward * 0.85;
  const far = gate.x + inward * 2.95;
  return [Math.min(near, far), Math.max(near, far)];
}

function airStep(previous: Air | null, seconds: number, { steer, pressed, held }: TrickInput): Air {
  let trick = previous?.trick ?? null;
  if (!trick && pressed) {
    trick = steer ? { kind: "spin", direction: Math.sign(steer), turns: 0 }
      : { kind: "grab", heldSeconds: 0, released: false };
  }
  if (trick?.kind === "spin") trick = { ...trick, turns: Math.min(1, trick.turns + rotationSpeed * seconds) };
  else if (trick?.kind === "grab" && !trick.released) {
    // A tap still gives the rider time to make a short grab.
    const heldSeconds = held ? trick.heldSeconds + seconds : Math.max(trick.heldSeconds, Math.min(minimumGrab, trick.heldSeconds + seconds));
    trick = { kind: "grab", heldSeconds, released: !held && heldSeconds >= minimumGrab };
  }
  return { seconds: (previous?.seconds ?? 0) + seconds, trick };
}

function landingPoints({ seconds, trick }: Air) {
  if (trick?.kind === "spin" && trick.turns === 1) return Math.round(120 * trick.turns + 80 * seconds);
  if (trick?.kind === "grab" && trick.heldSeconds >= minimumGrab) return Math.round(35 + 100 * trick.heldSeconds);
  return 0;
}

/** Uses the physics clock and swept positions so a render frame cannot skip a scoring line. */
export function scoreRide(course: SnowboardCourse, progress: RunProgress, from: RidingState, to: RidingState,
  trick: TrickInput): { progress: RunProgress; events: ScoreEvent[] } {
  const events: ScoreEvent[] = [];
  if (from.recovery > 0 || from === to) return { progress, events };
  if (to.recovery > 0) return { progress: { ...progress, air: null }, events: [{ type: "breakCombo" }] };

  let air = progress.air;
  if (to.airborne || air) {
    air = airStep(air, to.elapsedSeconds - from.elapsedSeconds, to.airborne ? trick : { ...trick, pressed: false, held: false });
    if (!to.airborne) {
      const points = landingPoints(air);
      if (points > 0) events.push({ type: "trick", points });
      air = null;
    }
  }

  const start = sampleCourse(course, from.distance, from.offset);
  const end = sampleCourse(course, to.distance, to.offset);
  let collected = progress.collected;
  const distance = to.distance - from.distance;
  if (distance > 0) {
    const reach = 0.85;
    for (const feature of course.features) {
      if (feature.distance > to.distance + reach) break;
      if (feature.distance < from.distance - reach) continue;
      const fraction = Math.max(0, Math.min(1, (feature.distance - from.distance) / distance));
      const x = start.x + (end.x - start.x) * fraction;
      if (feature.kind === "gate" && from.distance < feature.distance && to.distance >= feature.distance) {
        const [left, right] = gateLane(course, feature);
        if (x >= left && x <= right) events.push({ type: "points", points: gatePoints });
      }
      if (feature.kind === "pickup" && !collected.has(feature)) {
        const y = from.y + (to.y - from.y) * fraction;
        const at = from.distance + distance * fraction;
        if (Math.hypot(feature.x - x, feature.distance - at) <= reach && Math.abs(y + 0.6 - feature.y - pickupHeight) <= reach) {
          collected = new Set(collected).add(feature);
          events.push({ type: "points", points: pickupPoints });
        }
      }
    }
  }
  return { progress: { air, collected }, events };
}
