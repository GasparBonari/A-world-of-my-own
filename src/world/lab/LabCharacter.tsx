"use client";

import { useFrame } from "@react-three/fiber";
import { useLayoutEffect, useMemo, useRef } from "react";
import { Box3, type Group, type Material, type Object3D } from "three";
import { createCharacter } from "../player/character";
import { poseFrameAt, samplePose, type CharacterPose } from "../player/poseSampler";
import { characterPoses, expressionForPose, type CharacterExpression, type CharacterPoseName } from "../player/poses";
import type { CharacterJointPose } from "./characterJointPreview";

export function LabCharacter({ scene, material, jointPose, pose, poseFrame, expression, fixedPose, reducedMotion }: {
  scene: Object3D;
  material: Material;
  jointPose?: CharacterJointPose;
  pose?: CharacterPoseName;
  poseFrame?: number;
  expression?: CharacterExpression;
  fixedPose?: CharacterPose;
  reducedMotion: () => boolean;
}) {
  const character = useMemo(() => createCharacter(scene, material), [scene, material]);
  const groundOffset = useRef<Group>(null);
  const playback = useRef({ elapsed: 0, frame: 0 });

  useLayoutEffect(() => {
    character.setExpression(expression ?? expressionForPose(pose));
  }, [character, expression, pose]);

  useLayoutEffect(() => {
    const offset = groundOffset.current;
    if (!offset) return;
    const { mesh, setPose } = character;
    offset.position.y = 0;
    if (fixedPose) {
      setPose(fixedPose);
    } else if (pose) {
      const frame = poseFrame ?? 0;
      playback.current = { elapsed: 0, frame };
      setPose(samplePose(characterPoses[pose], frame));
    } else if (jointPose) {
      const { x, y, z } = jointPose.angles;
      setPose({ joints: { [jointPose.joint]: [x, y, z] } });
      if (x || y || z) {
        // The joint editor keeps the tilted feet clear of the lab floor.
        offset.updateWorldMatrix(true, false);
        mesh.updateMatrixWorld(true);
        offset.position.y = -new Box3().setFromObject(mesh, true).min.y;
      }
    }
  }, [character, fixedPose, jointPose, pose, poseFrame]);

  useLayoutEffect(() => () => {
    character.mesh.geometry.dispose();
    character.mesh.skeleton.dispose();
  }, [character]);

  useFrame((_, delta) => {
    if (!pose || poseFrame !== undefined) return;
    const clock = playback.current;
    clock.elapsed = reducedMotion() ? 0 : clock.elapsed + delta;
    const clip = characterPoses[pose];
    const frame = poseFrameAt(clock.elapsed) % clip.duration;
    if (frame === clock.frame) return;
    clock.frame = frame;
    character.setPose(samplePose(clip, frame));
  });

  return (
    <group ref={groundOffset}>
      <primitive object={character.mesh} />
    </group>
  );
}
