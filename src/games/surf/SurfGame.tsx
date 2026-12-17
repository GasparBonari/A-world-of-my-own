"use client";

import { useLayoutEffect, useMemo, useRef, useState } from "react";
import type { Group, Mesh } from "three";
import { gameInput, useGameStore } from "../../state/gameStore";
import { rideAudio } from "../../state/rideAudio";
import { useSettingsStore } from "../../state/settingsStore";
import type { GameKit } from "../../world/gameKit";
import type { SurfSite } from "../../world/locations/beach";
import { mixSurfFrames, paddleWipeout, placeSurfRig, restingCarry, restingPaddle, sampleSurfPose, surfPoses, type SurfClip } from "./poses";
import { createSpray } from "../core/spray";
import { carveEdge, closeSurf, surfSplashes } from "./effects";
import { finishWave, scoreWave, startWave, type WaveProgress } from "./scoring";
import { backAtRack, carrySpeed, startSurfer, stepSurfer, wipeoutDuration } from "./water";

const urls = ["character_surf", "board_surf"].map((name) => `/assets/gen/models/${name}.glb`);
const ridingPitch = 42 * Math.PI / 180;
const surfMessages = {
  turn: "Turn toward the beach",
  wait: "Wait for a set",
  paddle: "Wave approaching. Paddle!",
  pop: "Pop up now!",
  ride: "Hold Pump to climb. Release to drop.",
  miss: "Missed the wave",
  "over-falls": "Wipeout · Over the falls",
  "nose-dive": "Wipeout · Nose dive",
  whitewater: "Wipeout · Caught by whitewater",
  wipeout: "Wipeout",
};

export function SurfGame({ kit, site, reducedMotion }: { kit: GameKit; site: SurfSite; reducedMotion: () => boolean }) {
  const { material, rack, setBoardTaken, water } = site;
  const [{ scene: characterSource }, { scene: boardSource }] = kit.useWorldModels(urls);
  const character = useMemo(() => kit.createCharacter(characterSource, material), [kit, characterSource, material]);
  const board = useMemo(() => {
    boardSource.updateWorldMatrix(true, true);
    const parts: Mesh[] = [];
    boardSource.traverse((part) => { if (part instanceof kit.Mesh) parts.push(part); });
    const mesh = new kit.Mesh(kit.mergeModelGeometry(parts), material);
    mesh.castShadow = mesh.receiveShadow = true;
    return mesh;
  }, [kit, boardSource, material]);
  const atlas = kit.useAtlas();
  const spray = useMemo(() => createSpray(kit, atlas, ["water_3", "foam_1", "foam_3"], 24), [kit, atlas]);
  const parity = useRef(false);
  const root = useRef<Group>(null);
  const frame = useRef<Group>(null);
  const body = useRef<Group>(null);
  const boardGroup = useRef<Group>(null);
  const [start] = useState(() => {
    const [x, z] = water.lineup.center;
    return startSurfer({ ...rack, y: water.ground(rack.x, rack.z) }, Math.atan2(x - rack.x, z - rack.z));
  });
  const surfer = useRef(start);
  const wave = useRef<WaveProgress | null>(null);
  const animation = useRef({ elapsed: 0, key: -2, clip: undefined as SurfClip | undefined, pose: restingCarry, from: restingCarry, blend: 1 });

  useLayoutEffect(() => {
    setBoardTaken(true);
    return () => setBoardTaken(false);
  }, [setBoardTaken]);
  useLayoutEffect(() => () => {
    character.mesh.geometry.dispose();
    character.mesh.skeleton.dispose();
  }, [character]);
  useLayoutEffect(() => () => board.geometry.dispose(), [board]);
  useLayoutEffect(() => () => spray.dispose(), [spray]);
  useLayoutEffect(() => () => { rideAudio.speed = rideAudio.edge = rideAudio.surf = 0; }, []);

  kit.useSceneFrame((_, delta) => {
    if (!root.current || !frame.current || !body.current || !boardGroup.current) return;
    const { session, send, surfMessage, surfPop, surfRiding, surfOnFoot, surfRun } = useGameStore.getState();
    const playing = session?.phase === "playing";
    const paddle = playing && (gameInput.takePress("paddle") || gameInput.isHeld("paddle"));
    const left = playing && (gameInput.takePress("left") || gameInput.isHeld("left"));
    const right = playing && (gameInput.takePress("right") || gameInput.isHeld("right"));
    const steer = Number(right) - Number(left);
    const dive = playing && gameInput.isHeld("dive");
    const pop = playing && (gameInput.takePress("jump") || gameInput.isHeld("jump"));
    const run = playing && (gameInput.isHeld("run") || surfRun);
    const previous = surfer.current;
    const current = playing ? stepSurfer(previous, { paddle, steer, dive, pop, run }, water, Math.min(delta, 0.05)) : previous;
    if (playing && backAtRack(current, rack)) {
      send({ type: "leave" });
      return;
    }
    surfer.current = current;
    if (playing) {
      if (current.ride && wave.current) {
        const step = { ride: current.ride, x: current.x, metres: Math.hypot(current.x - previous.x, current.z - previous.z),
          seconds: Math.min(delta, 0.05) * water.waveRate() };
        const scored = scoreWave(wave.current, step, water.peakX);
        wave.current = scored.progress;
        for (const event of scored.events) send({ type: "score", event });
      } else if (current.ride) wave.current = startWave(current.ride);
      else if (wave.current) {
        for (const event of finishWave(wave.current)) send({ type: "score", event });
        send({ type: "endWave" });
        wave.current = null;
      }
    }
    const { x, z, y, speed, mode, heading, stroke, diveTime, wash, takeoff, ride, fall, cue } = current;
    if (playing && !reducedMotion()) {
      const stepped = spray.tick(Math.min(delta, 0.05));
      if (stepped) parity.current = !parity.current;
      for (const seed of surfSplashes(previous, current, stepped, parity.current)) spray.emit(seed);
      spray.draw();
    } else if (playing) spray.clear();
    rideAudio.speed = playing && ride ? Math.min(ride.speed / 9, 1) : 0;
    rideAudio.edge = playing ? carveEdge(current) * rideAudio.speed : 0;
    rideAudio.surf = useSettingsStore.getState().sound ? closeSurf(current, water.setCrests(x, z)) : 0;
    const message = cue ? surfMessages[cue] : null;
    const popWindow = cue === "pop";
    const riding = mode === "ride";
    const onFoot = mode === "carry" || mode === "wade";
    if (playing && (surfMessage !== message || surfPop !== popWindow || surfRiding !== riding || surfOnFoot !== onFoot)) {
      useGameStore.setState({ surfMessage: message, surfPop: popWindow, surfRiding: riding, surfOnFoot: onFoot });
    }
    const afloat = mode !== "carry" && mode !== "wade";
    // Let the board bob with the island while a panel holds the paddler in place.
    const height = afloat && !playing ? water.sea(x, z).lift : y;
    root.current.position.set(x, height, z);
    root.current.rotation.y = heading;
    kit.usePlayerStore.setState({
      position: { x, y: height, z }, facing: heading, velocity: { x: 0, z: 0 },
      // The camera rises over the crest as the take-off window opens, so the board and its spray stay in view.
      focusHeight: takeoff || ride || popWindow ? 1 : mode === "sit" ? 0.8 : afloat ? 0.5 : undefined,
      focusPitch: takeoff || ride || popWindow ? ridingPitch : undefined,
      state: "idle",
    }, true);

    const turning = ride && Math.abs(ride.across - ride.side * ride.speed) > 0.8;
    const ridePose = turning ? (ride.side < 0 ? surfPoses["carve-left"] : surfPoses["carve-right"])
      : ride && ride.line > 0.57 ? surfPoses.crouch : surfPoses.stand;
    const clip: SurfClip = mode === "wipeout" ? (fall === "whitewater" ? surfPoses.wipeout : paddleWipeout)
      : mode === "takeoff" ? surfPoses["pop-up"]
      : mode === "ride" ? ridePose
      : diveTime !== null ? surfPoses["duck-dive"]
      : mode === "carry" && speed > carrySpeed + 0.4 ? surfPoses["carry-run"]
      : mode === "sit" && steer ? surfPoses["sit-turn"]
      : surfPoses[mode];
    const playback = animation.current;
    const changed = playback.clip !== clip;
    if (playing && changed) {
      playback.elapsed = 0;
      playback.from = playback.pose;
      playback.blend = reducedMotion() ? 1 : 0;
    }
    if (playing) playback.elapsed += Math.min(delta, 0.05) * Math.min(1, speed / 1.5);
    const resting = (mode === "paddle" && diveTime === null && ((!paddle && !steer) || wash > 0)) ||
      (mode === "carry" && speed < 0.08);
    const time = mode === "wipeout" ? wipeoutDuration - wash
      : diveTime ?? takeoff?.elapsed ?? (afloat ? stroke : playback.elapsed);
    const tick = Math.floor(time * 12);
    const key = resting ? -1 : clip.once ? Math.min(tick, clip.duration - 1) : tick % clip.duration;
    if (playback.key === -2 || (playing && (changed || key !== playback.key || playback.blend < 1))) {
      const target = resting ? (afloat ? restingPaddle : restingCarry) : sampleSurfPose(clip, key);
      if (playing) playback.blend = Math.min(1, playback.blend + Math.min(delta, 0.05) * 6);
      playback.pose = playback.blend === 1 ? target : mixSurfFrames(playback.from, target, playback.blend);
      playback.clip = clip;
      playback.key = key;
      placeSurfRig({ frame: frame.current, body: body.current, board: boardGroup.current }, playback.pose);
      character.setPose({ joints: playback.pose.joints });
    }
    if ((mode === "paddle" && diveTime === null) || mode === "sit" || takeoff || ride) {
      // Follow the slope under the rails so the nose and tail read against the same wave as the rider.
      const dx = Math.sin(heading) * 0.65;
      const dz = Math.cos(heading) * 0.65;
      const nose = water.sea(x + dx, z + dz).lift;
      const tail = water.sea(x - dx, z - dz).lift;
      const pitch = -Math.atan2(nose - tail, 1.3);
      frame.current.rotation.x = playback.pose.tilt[0] * Math.PI / 180 + pitch * playback.blend;
    }
    if (mode === "wipeout" && (fall === "nose-dive" || fall === "over-falls") && !reducedMotion()) {
      // The board's nose buries on the drop before it washes sideways.
      frame.current.rotation.x = playback.pose.tilt[0] * Math.PI / 180 + Math.min(1, wash / wipeoutDuration) ** 4 * 0.65;
    }
    if (mode === "wade" && playback.blend === 1) {
      const ahead = playback.pose.board.at[2];
      const surface = water.sea(x + Math.sin(heading) * ahead, z + Math.cos(heading) * ahead).lift;
      boardGroup.current.position.y = Math.max(0.13, surface - height - 0.12);
    }
  }, -3);

  return (
    <>
      <primitive object={spray.mesh} />
      <group ref={root} name="surfer" position={[start.x, start.y, start.z]}>
        <group ref={frame}>
          <group ref={body}><primitive object={character.mesh} /></group>
          <group ref={boardGroup}><primitive object={board} /></group>
        </group>
      </group>
    </>
  );
}
