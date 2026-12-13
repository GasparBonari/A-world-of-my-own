"use client";

import { useLayoutEffect, useMemo, useRef, type RefObject } from "react";
import { Vector3, type Group, type Material, type Object3D } from "three";
import { usePlayerStore, type PlayerState } from "../../state/playerStore";
import type { WorldInput } from "../engine/input";
import type { InputIntent } from "../engine/inputIntent";
import { createCharacter } from "./character";
import { createPlayerState, stepPlayer, type PlayerSpawn, type PlayerWorld } from "./controller";
import { mixPoses, poseFrameAt, samplePose, type CharacterPose } from "./poseSampler";
import { characterPoses, expressionForPose } from "./poses";
import { useSceneFrame } from "../engine/stage";

// Clip changes ease over two 12 fps frames instead of cutting between poses.
const blendFrames = 2;

function clipFor(state: PlayerState["state"]) {
  // Standing up plays the sit clip backwards.
  return state === "stand" ? characterPoses.sit : characterPoses[state];
}

type PlayerProps = {
  scene: Object3D;
  material: Material;
  spawn: PlayerSpawn;
  world: PlayerWorld;
  reducedMotion: () => boolean;
  input: RefObject<WorldInput | null>;
  takenOver?: boolean;
  onInput?: (intent: InputIntent) => void;
  resolveIntent?: (player: PlayerState, intent: InputIntent, blocked: boolean, delta: number) => InputIntent;
  /** A scripted action (sitting, reaching) that replaces the controller while it returns a state. */
  perform?: (player: PlayerState, delta: number, reducedMotion: boolean) => PlayerState | null;
};

export function Player({ scene, material, spawn, world, reducedMotion, input, takenOver = false, onInput, resolveIntent, perform }: PlayerProps) {
  const character = useMemo(() => createCharacter(scene, material), [scene, material]);
  const forward = useMemo(() => new Vector3(), []);
  const group = useRef<Group>(null);
  const playback = useRef<{ elapsed: number; key: number; from: CharacterPose | null; pose: CharacterPose | null }>(
    { elapsed: 0, key: -1, from: null, pose: null });

  useLayoutEffect(() => {
    playback.current = { elapsed: 0, key: -1, from: null, pose: null };
    usePlayerStore.setState(createPlayerState(spawn), true);
    group.current?.position.copy(spawn.position);
    group.current?.rotation.set(0, spawn.facing, 0);
  }, [spawn]);

  useLayoutEffect(() => {
    playback.current.key = -1;
    return () => {
      character.mesh.geometry.dispose();
      character.mesh.skeleton.dispose();
    };
  }, [character]);

  useSceneFrame(({ camera }, delta) => {
    if (!group.current || !input.current || takenOver) return;
    const raw = input.current.read(camera.getWorldDirection(forward));
    const previous = usePlayerStore.getState();
    const reduceMotion = reducedMotion();
    const intent = resolveIntent?.(previous, raw, input.current.blocked(), delta) ?? raw;
    const stopped = previous.state === "idle" && !previous.velocity.x && !previous.velocity.z;
    const player = perform?.(previous, delta, reduceMotion) ?? (input.current.blocked()
      ? stopped ? previous : createPlayerState(previous)
      : stepPlayer(previous, intent, world, delta, reduceMotion));
    if (player !== previous) usePlayerStore.setState(player, true);
    group.current.position.set(player.position.x, player.position.y, player.position.z);
    group.current.rotation.y = player.facing;
    if (process.env.NODE_ENV === "development") onInput?.(intent);

    const clock = playback.current;
    if (player.state !== previous.state) {
      clock.elapsed = 0;
      clock.key = -1;
      clock.from = reduceMotion ? null : clock.pose;
    } else {
      const held = player.state === "idle" || player.state === "type";
      clock.elapsed = reduceMotion && held ? 0 : clock.elapsed + delta;
    }
    const clip = clipFor(player.state);
    const tick = poseFrameAt(clock.elapsed);
    const frame = clip.once ? Math.min(tick, clip.duration - 1) : tick % clip.duration;
    const blending = clock.from ? Math.min(tick, blendFrames) : blendFrames;
    const key = frame * (blendFrames + 1) + blending;
    if (key === clock.key) return;
    clock.key = key;
    const target = samplePose(clip, player.state === "stand" ? clip.duration - 1 - frame : frame);
    const pose = clock.from ? mixPoses(clock.from, target, (blending + 1) / (blendFrames + 1)) : target;
    if (blending === blendFrames) clock.from = null;
    clock.pose = pose;
    character.setPose(pose);
    character.setExpression(expressionForPose(player.state));
  }, -3);

  return (
    <group ref={group} name={takenOver ? "explorer" : "player"} visible={!takenOver}>
      <primitive object={character.mesh} />
    </group>
  );
}
