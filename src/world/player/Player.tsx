"use client";

import { useFrame } from "@react-three/fiber";
import { useLayoutEffect, useMemo, useRef, type RefObject } from "react";
import { Vector3, type Group, type Material, type Object3D } from "three";
import { usePlayerStore, type PlayerState } from "../../state/playerStore";
import type { WorldInput } from "../engine/input";
import type { InputIntent } from "../engine/inputIntent";
import { createCharacter } from "./character";
import { createPlayerState, stepPlayer, type PlayerSpawn, type PlayerWorld } from "./controller";
import { poseFrameAt, samplePose } from "./poseSampler";
import { characterPoses } from "./poses";

type PlayerProps = {
  scene: Object3D;
  material: Material;
  spawn: PlayerSpawn;
  world: PlayerWorld;
  reducedMotion: () => boolean;
  input: RefObject<WorldInput | null>;
  onInput?: (intent: InputIntent) => void;
  resolveIntent?: (player: PlayerState, intent: InputIntent, blocked: boolean, delta: number) => InputIntent;
};

export function Player({ scene, material, spawn, world, reducedMotion, input, onInput, resolveIntent }: PlayerProps) {
  const character = useMemo(() => createCharacter(scene, material), [scene, material]);
  const forward = useMemo(() => new Vector3(), []);
  const group = useRef<Group>(null);
  const playback = useRef({ elapsed: 0, frame: -1 });

  useLayoutEffect(() => {
    playback.current = { elapsed: 0, frame: -1 };
    usePlayerStore.setState(createPlayerState(spawn), true);
  }, [spawn]);

  useLayoutEffect(() => {
    playback.current.frame = -1;
    return () => {
      character.mesh.geometry.dispose();
      character.mesh.skeleton.dispose();
    };
  }, [character]);

  useFrame(({ camera }, delta) => {
    if (!group.current || !input.current) return;
    const raw = input.current.read(camera.getWorldDirection(forward));
    const previous = usePlayerStore.getState();
    const reduceMotion = reducedMotion();
    const intent = resolveIntent?.(previous, raw, input.current.blocked(), delta) ?? raw;
    const stopped = previous.state === "idle" && !previous.velocity.x && !previous.velocity.z;
    const player = input.current.blocked()
      ? stopped ? previous : createPlayerState(previous)
      : stepPlayer(previous, intent, world, delta, reduceMotion);
    if (player !== previous) usePlayerStore.setState(player, true);
    group.current.position.set(player.position.x, player.position.y, player.position.z);
    group.current.rotation.y = player.facing;
    onInput?.(intent);

    const clock = playback.current;
    if (player.state !== previous.state) {
      clock.elapsed = 0;
      clock.frame = -1;
    } else {
      clock.elapsed = reduceMotion && player.state === "idle" ? 0 : clock.elapsed + delta;
    }
    const clip = characterPoses[player.state];
    const frame = poseFrameAt(clock.elapsed) % clip.duration;
    if (frame === clock.frame) return;
    clock.frame = frame;
    character.setPose(samplePose(clip, frame));
  }, -3);

  return (
    <group ref={group} name="player">
      <primitive object={character.mesh} />
    </group>
  );
}
