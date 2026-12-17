"use client";

import { useLayoutEffect, useMemo, useRef, useState } from "react";
import type { Group } from "three";
import { gameInput, useGameStore } from "../../state/gameStore";
import { rideAudio } from "../../state/rideAudio";
import type { GameProps } from "../GameScene";
import { generateCourse, sampleCourse } from "./course";
import { snowboardPoses, type SnowboardPoseName } from "./poses";
import { ridingSurface, snowAtX, startRide, stepRide, type RidingState } from "./riding";
import { courseModels, courseScenery, modelGeometry } from "./scenery";
import { scoreRide, startProgress, type RunProgress } from "./scoring";
import { createSnowSpray } from "./snowSpray";

const riderModels = ["character_snow", "board_snow"].map((name) => `/assets/gen/models/${name}.glb`);
const sceneryModels = courseModels.map((name) => `/assets/gen/models/${name}.glb`);
const radians = Math.PI / 180;
const chaseBack = 6.7;
const lookAhead = 10;
const impactDuration = 0.2;

function ridingPose(run: RidingState, braking: boolean, trick?: "grab" | "spin"): SnowboardPoseName {
  if (run.recovery > 0) return "crash";
  if (run.airborne) return trick ?? "air";
  if (braking) return "crouch";
  if (run.lateralSpeed < -1.6) return "carve-left";
  if (run.lateralSpeed > 1.6) return "carve-right";
  return "ride";
}

export function SnowboardGame({ kit, camera, quality, reducedMotion }: GameProps) {
  const { Sky, Sun, goldenHour } = kit;
  const mountainSky = useMemo(() => ({
    ...goldenHour, sky: { ...goldenHour.sky, distantSea: goldenHour.sky.bands[0] },
  }), [goldenHour]);
  const atlas = kit.useAtlas();
  const spray = useMemo(() => createSnowSpray(kit, atlas), [kit, atlas]);
  const models = kit.useWorldModels(sceneryModels);
  const [{ scene: characterSource }, { scene: boardSource }] = kit.useWorldModels(riderModels);
  const [course] = useState(() => generateCourse(Math.random() * 0x100000000));
  const scenery = useMemo(() => courseScenery(kit, course, atlas, models.map(({ scene }) => scene)), [kit, course, atlas, models]);
  const material = useMemo(() => kit.createWorldMaterial(atlas, { swatch: goldenHour.sky.bands[0] }), [kit, atlas, goldenHour]);
  const character = useMemo(() => kit.createCharacter(characterSource, material), [kit, characterSource, material]);
  const board = useMemo(() => {
    const mesh = new kit.Mesh(modelGeometry(kit, boardSource), material);
    mesh.castShadow = mesh.receiveShadow = true;
    mesh.rotation.y = -Math.PI / 2;
    return mesh;
  }, [kit, boardSource, material]);
  const focus = useMemo(() => new kit.Vector3(), [kit]);
  const fallCenter = useMemo(() => new kit.Vector3(), [kit]);
  const ground = useRef<Group>(null);
  const rider = useRef<Group>(null);
  const stance = useRef<Group>(null);
  const run = useRef(startRide(course));
  const progress = useRef<RunProgress>(startProgress());
  const animation = useRef<{ pose?: SnowboardPoseName; clock: number; spin: number; impact: number }>({ clock: 0, spin: 0, impact: 0 });

  useLayoutEffect(() => () => spray.dispose(), [spray]);
  useLayoutEffect(() => () => { rideAudio.speed = rideAudio.edge = 0; }, []);
  useLayoutEffect(() => () => scenery.dispose(), [scenery]);
  useLayoutEffect(() => () => material.dispose(), [material]);
  useLayoutEffect(() => () => board.geometry.dispose(), [board]);
  useLayoutEffect(() => () => {
    character.mesh.geometry.dispose();
    character.mesh.skeleton.dispose();
  }, [character]);
  useLayoutEffect(() => useGameStore.subscribe(({ session }, previous) => {
    const from = previous.session?.phase;
    if (from === "playing" && session?.phase !== "playing") rideAudio.speed = rideAudio.edge = 0;
    if (session?.phase === "countdown" && (from === "intro" || from === "result")) {
      run.current = startRide(course);
      progress.current = startProgress();
      animation.current = { clock: 0, spin: 0, impact: 0 };
    }
  }), [course]);

  kit.useSceneFrame((_, delta) => {
    if (!rider.current || !stance.current || !ground.current) return;
    const { session, send } = useGameStore.getState();
    const playing = session?.phase === "playing";
    const brake = playing && gameInput.isHeld("brake");
    const previous = run.current;
    if (playing) {
      const steer = Number(gameInput.isHeld("right")) - Number(gameInput.isHeld("left"));
      const trickHeld = gameInput.isHeld("trick");
      const next = stepRide(course, previous, { steer, brake, jump: gameInput.takePress("jump"), trickHeld }, delta);
      const scored = scoreRide(course, progress.current, previous, next, { steer, pressed: gameInput.takePress("trick"), held: trickHeld });
      run.current = next;
      progress.current = scored.progress;
      for (const event of scored.events) send({ type: "score", event });
    }
    const current = run.current;
    scenery.update(ground.current, current.distance, quality, progress.current.collected);

    const { distance, offset, speed, lateralSpeed, y, airborne } = current;
    const { x, z } = sampleCourse(course, distance, offset);
    const near = sampleCourse(course, distance - 0.25, offset);
    const far = sampleCourse(course, distance + 0.25, offset);
    const turn = Math.atan((far.x - near.x) / 0.5 + lateralSpeed / Math.max(3, speed));
    rider.current.position.set(x, y, z);

    const grounded = playing && !airborne && current.recovery === 0;
    const edge = grounded && speed > 1 ? Math.min(1, Math.abs(lateralSpeed) / 6 + (brake ? 0.65 : 0)) : 0;
    rideAudio.speed = playing ? Math.min(speed / 10, 1) : 0;
    rideAudio.edge = edge * rideAudio.speed;

    const playback = animation.current;
    const crashed = current.recovery > 0 && previous.recovery === 0;
    const animateEffects = playing && !reducedMotion();
    if (animateEffects) {
      const landed = grounded && previous.airborne;
      spray.update(delta, rider.current.position, turn, edge, -Math.sign(lateralSpeed), landed);
      playback.impact = crashed ? impactDuration : Math.max(0, playback.impact - delta);
    } else {
      spray.clear();
      playback.impact = 0;
    }
    if (playing) playback.clock -= delta;
    if (!playback.pose || (playing && (playback.clock <= 0 || crashed || previous.airborne !== airborne))) {
      const trick = progress.current.air?.trick;
      const activeTrick = trick?.kind === "grab" && !trick.released ? "grab"
        : trick?.kind === "spin" && trick.turns < 1 ? "spin" : undefined;
      const pose = ridingPose(current, brake, activeTrick);
      if (playback.pose !== pose) character.setPose(snowboardPoses[pose].rider);
      playback.pose = pose;
      playback.spin = trick?.kind === "spin" ? -trick.direction * trick.turns * 2 * Math.PI : 0;
      playback.clock = 1 / 12;
    }
    rider.current.rotation.y = Math.PI / 2 - turn + (airborne ? playback.spin : 0);
    const pose = snowboardPoses[playback.pose];
    const pitch = Math.atan2(
      ridingSurface(course, distance + 0.25, offset).y - ridingSurface(course, distance - 0.25, offset).y, 0.5,
    );
    // Ease the board toward the slope while there is little room under its tips.
    const clearance = airborne ? Math.min(1, (y - ridingSurface(course, distance, offset).y) / 0.55) : 1;
    const slope = airborne ? pitch * (1 - clearance) : pitch;
    stance.current.position.y = airborne ? 0 : pose.height;
    stance.current.rotation.set(pose.tilt[0] * radians * clearance, pose.tilt[1] * radians * clearance,
      slope + pose.tilt[2] * radians * clearance, "ZXY");

    focus.set(x, y, z);
    const shoulder = Math.min(1.75, camera.aspect * 1.4);
    const cameraX = x - shoulder - Math.sin(turn) * 1.35;
    const recoil = playback.impact / impactDuration;
    const shake = Math.cos(recoil * 14) * recoil * 0.09;
    camera.position.set(cameraX, snowAtX(course, distance - chaseBack, cameraX) + 3.2 + shake, z + chaseBack);
    const look = sampleCourse(course, distance + lookAhead, offset * 0.7);
    let lookX: number;
    if (current.recovery > 0) {
      // Frame the sprawled rider around their torso instead of their board.
      stance.current.localToWorld(fallCenter.set(0, 0.65, 0));
      const projection = (camera.position.z - look.z) / (camera.position.z - fallCenter.z);
      lookX = cameraX + (fallCenter.x - cameraX) * projection;
    } else {
      const throughRider = x + (x - cameraX) * lookAhead / chaseBack;
      const leadLimit = (chaseBack + lookAhead) * Math.tan(camera.fov * radians / 2) * camera.aspect * 0.36;
      lookX = throughRider + Math.max(-leadLimit, Math.min(leadLimit, look.x - throughRider));
    }
    camera.lookAt(lookX, look.y + 0.45 + shake, look.z);
    if (playing && distance >= course.length) send({ type: "finish", elapsedMs: current.elapsedSeconds * 1000 });
  }, -2);

  return (
    <>
      <Sky atlas={atlas} preset={mountainSky} quality={quality} reducedMotion={reducedMotion} />
      <Sun preset={goldenHour} focus={focus} />
      <group ref={ground} />
      <primitive object={spray.mesh} />
      <group ref={rider}>
        <group ref={stance}>
          <primitive object={character.mesh} />
          <primitive object={board} />
        </group>
      </group>
    </>
  );
}
