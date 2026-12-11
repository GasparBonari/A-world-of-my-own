"use client";

import { useLayoutEffect, useMemo, useRef, useState } from "react";
import type { Group } from "three";
import { gameInput, useGameStore } from "../../state/gameStore";
import type { GameProps } from "../GameScene";
import { generateCourse, sampleCourse } from "./course";
import { snowboardPoses, type SnowboardPoseName } from "./poses";
import { ridingSurface, snowAtX, startRide, stepRide, type RidingState } from "./riding";
import { courseModels, courseScenery, modelGeometry } from "./scenery";
import { scoreRide, startProgress, type RunProgress } from "./scoring";

const riderModels = ["character_snow", "board_snow"].map((name) => `/assets/gen/models/${name}.glb`);
const sceneryModels = courseModels.map((name) => `/assets/gen/models/${name}.glb`);
const radians = Math.PI / 180;
const chaseBack = 6.7;
const lookAhead = 10;

function ridingPose(run: RidingState, braking: boolean, grabbing: boolean): SnowboardPoseName {
  if (run.recovery > 0) return "crash";
  if (run.airborne) return grabbing ? "grab" : "air";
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
  const ground = useRef<Group>(null);
  const rider = useRef<Group>(null);
  const stance = useRef<Group>(null);
  const run = useRef(startRide(course));
  const progress = useRef<RunProgress>(startProgress());
  const animation = useRef<{ pose?: SnowboardPoseName; clock: number; spin: number }>({ clock: 0, spin: 0 });

  useLayoutEffect(() => () => scenery.dispose(), [scenery]);
  useLayoutEffect(() => () => material.dispose(), [material]);
  useLayoutEffect(() => () => board.geometry.dispose(), [board]);
  useLayoutEffect(() => () => {
    character.mesh.geometry.dispose();
    character.mesh.skeleton.dispose();
  }, [character]);
  useLayoutEffect(() => useGameStore.subscribe(({ session }, previous) => {
    const from = previous.session?.phase;
    if (session?.phase === "countdown" && (from === "intro" || from === "result")) {
      run.current = startRide(course);
      progress.current = startProgress();
      animation.current = { clock: 0, spin: 0 };
    }
  }), [course]);

  kit.useSceneFrame((_, delta) => {
    if (!rider.current || !stance.current || !ground.current) return;
    const { session, send } = useGameStore.getState();
    const playing = session?.phase === "playing";
    const brake = playing && gameInput.isHeld("brake");
    if (playing) {
      const steer = Number(gameInput.isHeld("right")) - Number(gameInput.isHeld("left"));
      const previous = run.current;
      const next = stepRide(course, previous, { steer, brake, jump: gameInput.takePress("jump") }, delta);
      const scored = scoreRide(course, progress.current, previous, next, steer, gameInput.takePress("trick"));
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

    const playback = animation.current;
    if (playing) playback.clock -= delta;
    if (!playback.pose || (playing && playback.clock <= 0)) {
      const trick = progress.current.air?.trick;
      const pose = ridingPose(current, brake, trick?.kind === "grab");
      if (playback.pose !== pose) character.setPose(snowboardPoses[pose].rider);
      playback.pose = pose;
      playback.spin = trick?.kind === "spin" ? -trick.direction * trick.turns * 2 * Math.PI : 0;
      playback.clock = 1 / 12;
    }
    rider.current.rotation.y = Math.PI / 2 - turn + (airborne ? playback.spin : 0);
    const pose = snowboardPoses[playback.pose];
    const pitch = airborne ? 0 : Math.atan2(
      ridingSurface(course, distance + 0.25, offset).y - ridingSurface(course, distance - 0.25, offset).y, 0.5,
    );
    stance.current.position.y = airborne ? 0 : pose.height;
    stance.current.rotation.set(pose.tilt[0] * radians, pose.tilt[1] * radians, pitch + pose.tilt[2] * radians, "ZXY");

    focus.set(x, y, z);
    const shoulder = Math.min(1.75, camera.aspect * 1.4);
    const cameraX = x - shoulder - Math.sin(turn) * 1.35;
    camera.position.set(cameraX, snowAtX(course, distance - chaseBack, cameraX) + 3.2, z + chaseBack);
    const look = sampleCourse(course, distance + lookAhead, offset * 0.7);
    // Lead the turn within a fraction of the frame so the rider stays visible in portrait.
    const throughRider = x + (x - cameraX) * lookAhead / chaseBack;
    const leadLimit = (chaseBack + lookAhead) * Math.tan(camera.fov * radians / 2) * camera.aspect * 0.36;
    const lead = Math.max(-leadLimit, Math.min(leadLimit, look.x - throughRider));
    camera.lookAt(throughRider + lead, look.y + 0.45, look.z);
    if (playing && distance >= course.length) send({ type: "finish", elapsedMs: current.elapsedSeconds * 1000 });
  }, -2);

  return (
    <>
      <Sky atlas={atlas} preset={mountainSky} quality={quality} reducedMotion={reducedMotion} />
      <Sun preset={goldenHour} focus={focus} />
      <group ref={ground} />
      <group ref={rider}>
        <group ref={stance}>
          <primitive object={character.mesh} />
          <primitive object={board} />
        </group>
      </group>
    </>
  );
}
