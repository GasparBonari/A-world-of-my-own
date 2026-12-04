"use client";

import { useThree } from "@react-three/fiber";
import { useCallback, useMemo, type RefObject } from "react";
import { Vector3, type Object3D } from "three";
import { useWorldStore } from "../../state/worldStore";
import { cabinCameraBounds } from "../assets/cabinCameraBounds";
import { CameraRig } from "../engine/CameraRig";
import type { WorldInput } from "../engine/input";
import { LabCameraPan } from "./LabCameraPan";
import { playerSpawn, sampleDioramaPlayerGround } from "./dioramaLayout";

const overviewAnchor = new Vector3(0.98, 3.4, -0.38);
const canPan = () => useWorldStore.getState().cameraMode === "diorama";
const cameraGround = (x: number, z: number) => Math.max(0, sampleDioramaPlayerGround(x, z)?.height ?? 0);

type DioramaCameraProps = {
  cabin: Object3D;
  focus: Vector3;
  initialExploreYaw?: number;
  input: RefObject<WorldInput | null>;
  reducedMotion: () => boolean;
};

export function DioramaCamera({ cabin, focus, initialExploreYaw, input, reducedMotion }: DioramaCameraProps) {
  const get = useThree((state) => state.get);
  const framingOffset = useMemo(() => overviewAnchor.clone().sub(playerSpawn.position), []);
  const panOffset = useMemo(() => new Vector3(), []);
  const panStep = useMemo(() => new Vector3(), []);
  const buildings = useMemo(() => cabinCameraBounds(cabin), [cabin]);

  const pan = useCallback((x: number, y: number) => {
    panOffset.add(panStep.set(x, y, 0).applyQuaternion(get().camera.quaternion));
  }, [get, panOffset, panStep]);

  return (
    <>
      <CameraRig
        focus={focus}
        framingOffset={framingOffset}
        panOffset={panOffset}
        reducedMotion={reducedMotion}
        explore={{ buildings, heightAt: cameraGround, input, initialYaw: initialExploreYaw }}
      />
      <LabCameraPan onPan={pan} keyboard={false} enabled={canPan} reducedMotion={reducedMotion} />
    </>
  );
}
