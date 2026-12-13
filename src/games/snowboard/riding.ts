import { sampleCourse, snowboardTargetSpeed, type CourseFeature, type SnowboardCourse } from "./course";
import { kickerDeckEnd, kickerHalfWidth, kickerProfile, kickerSizes } from "./kickerProfile";

export type RidingState = {
  distance: number;
  offset: number;
  speed: number;
  lateralSpeed: number;
  y: number;
  verticalSpeed: number;
  airborne: boolean;
  recovery: number;
  elapsedSeconds: number;
};

export type RidingInput = { steer: number; brake: boolean; jump: boolean; trickHeld: boolean };

const gravity = 12;
const recoverySeconds = 1.15;
const profiles = {
  kicker: kickerProfile(kickerSizes.kicker.height, kickerSizes.kicker.length),
  kicker_big: kickerProfile(kickerSizes.kicker_big.height, kickerSizes.kicker_big.length),
};

export function startRide(course: SnowboardCourse): RidingState {
  return { distance: 0, offset: 0, speed: 0, lateralSpeed: 0, y: sampleCourse(course, 0).y,
    verticalSpeed: 0, airborne: false, recovery: 0, elapsedSeconds: 0 };
}

export function snowAtX(course: SnowboardCourse, distance: number, x: number) {
  return sampleCourse(course, distance, x - sampleCourse(course, distance).x).y;
}

/** Downhill grade at a prop's root. The mesh and collision surface use the same local slope. */
export function propGrade(course: SnowboardCourse, { distance, x }: Pick<CourseFeature, "distance" | "x">) {
  return snowAtX(course, distance + 0.5, x) - snowAtX(course, distance - 0.5, x);
}

export function ridingSurface(course: SnowboardCourse, distance: number, offset: number) {
  const ground = sampleCourse(course, distance, offset);
  for (const feature of course.features) {
    if (feature.distance > distance + 4) break;
    const { variant } = feature;
    if (variant !== "kicker" && variant !== "kicker_big") continue;
    const { width, height, length } = kickerSizes[variant];
    const z = feature.distance - distance;
    if (Math.abs(z) > length / 2 || Math.abs(ground.x - feature.x) > kickerHalfWidth(width, height, 0)) continue;
    const profile = profiles[variant];
    for (let index = 1; index < profile.length; index++) {
      const [endZ, endY] = profile[index];
      if (z < endZ) continue;
      const [startZ, startY] = profile[index - 1];
      const top = startY + (endY - startY) * (startZ - z) / (startZ - endZ);
      if (Math.abs(ground.x - feature.x) > kickerHalfWidth(width, height, top)) break;
      const y = Math.max(ground.y, feature.y + propGrade(course, feature) * -z + top);
      return { y, lip: feature.distance + length * (kickerDeckEnd - 0.5) };
    }
  }
  return { y: ground.y, lip: undefined };
}

function approach(value: number, target: number, change: number) {
  return value + Math.sign(target - value) * Math.min(Math.abs(target - value), change);
}

function hitsObstacle(course: SnowboardCourse, distance: number, x: number, boardY: number) {
  for (const feature of course.features) {
    const dz = feature.distance - distance;
    if (dz > 2.6) break;
    if (dz < -2.6 || (feature.kind !== "pine" && feature.kind !== "rock")) continue;
    const radius = feature.radius + 0.4;
    if (feature.kind === "rock" && boardY > feature.y + 1.35) continue;
    if ((feature.x - x) ** 2 + dz ** 2 < radius ** 2) return true;
  }
  return false;
}

function advance(course: SnowboardCourse, run: RidingState, input: RidingInput, dt: number): RidingState {
  if (run.recovery > 0) {
    const recovery = Math.max(0, run.recovery - dt);
    const elapsedSeconds = run.elapsedSeconds + dt;
    if (recovery > 0) return { ...run, recovery, elapsedSeconds };
    return { ...startRide(course), distance: run.distance, y: sampleCourse(course, run.distance).y, elapsedSeconds };
  }

  const steer = Math.max(-1, Math.min(1, input.steer));
  const cruise = snowboardTargetSpeed + 2.4 * Math.abs(steer);
  const speed = approach(run.speed, input.brake ? 3.2 : cruise, dt * (input.brake ? 9 : 4));
  const lateralSpeed = approach(run.lateralSpeed, steer * speed * 0.68, dt * (run.airborne ? 5 : 23));
  const edge = course.halfWidth - 0.8;
  const offset = Math.max(-edge, Math.min(edge, run.offset + lateralSpeed * dt));
  const distance = Math.min(course.length, run.distance + speed * dt);
  const elapsedSeconds = run.elapsedSeconds + (distance === course.length ? (distance - run.distance) / speed : dt);
  const surface = ridingSurface(course, distance, offset);
  const x = sampleCourse(course, distance, offset).x;

  let verticalSpeed = run.verticalSpeed - gravity * dt;
  let airborne = run.airborne;
  if (!airborne) {
    const { lip } = ridingSurface(course, run.distance, run.offset);
    const leavesLip = lip !== undefined && run.distance < lip && distance >= lip && speed > 5;
    airborne = input.jump || leavesLip;
    verticalSpeed = airborne ? (leavesLip ? 2.1 + speed * 0.21 : 3.9) : 0;
  }
  const y = airborne ? run.y + verticalSpeed * dt : surface.y;
  airborne = airborne && y > surface.y;
  const boardY = airborne ? y : surface.y;

  const heldThroughLanding = run.airborne && !airborne && input.trickHeld;
  if (heldThroughLanding || hitsObstacle(course, distance, x, boardY)) {
    return { distance, offset, speed: 0, lateralSpeed: 0, y: surface.y, verticalSpeed: 0,
      airborne: false, recovery: recoverySeconds, elapsedSeconds };
  }
  return { distance, offset, speed, lateralSpeed, y: boardY, verticalSpeed: airborne ? verticalSpeed : 0,
    airborne, recovery: 0, elapsedSeconds };
}

/** Small steps keep a dropped frame from skipping a lip, a landing or an obstacle. */
export function stepRide(course: SnowboardCourse, run: RidingState, input: RidingInput, seconds: number): RidingState {
  if (!Number.isFinite(seconds) || seconds <= 0 || run.distance >= course.length) return run;
  const elapsed = Math.min(seconds, 0.15);
  const steps = Math.ceil(elapsed * 120);
  let current = run;
  for (let step = 0; step < steps && current.distance < course.length; step++) {
    current = advance(course, current, input.jump && step > 0 ? { ...input, jump: false } : input, elapsed / steps);
  }
  return current;
}
