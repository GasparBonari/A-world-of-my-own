"use client";

import { useThree } from "@react-three/fiber";
import { useCallback, useMemo, type RefObject } from "react";
import { Box3, Mesh, Vector3, type Object3D } from "three";
import { useWorldStore } from "../../state/worldStore";
import { readModelColliders } from "../assets/modelColliders";
import { CameraRig } from "../engine/CameraRig";
import type { WorldInput } from "../engine/input";
import { LabCameraPan } from "./LabCameraPan";
import { playerSpawn, sampleDioramaPlayerGround } from "./dioramaLayout";

const overviewAnchor = new Vector3(0.98, 3.4, -0.38);
const canPan = () => useWorldStore.getState().cameraMode === "diorama";
const cameraGround = (x: number, z: number) => Math.max(0, sampleDioramaPlayerGround(x, z)?.height ?? 0);

function cabinCameraBounds(cabin: Object3D) {
  const frontWall = cabin.getObjectByName("cut_wall_pz");
  const door = cabin.getObjectByName("door_leaf");
  const spans = frontWall?.children.filter((child) => child.name.startsWith("col_box"))
    .flatMap(readModelColliders).filter((collider) => collider.shape === "box").sort((a, b) => a.x - b.x) ?? [];
  const [left, right] = spans;
  const openingTop = door ? new Box3().setFromObject(door, true).max.y : undefined;
  const bounds: Box3[] = [];

  cabin.traverse((node) => {
    if (!(node instanceof Mesh)) return;
    const box = new Box3().setFromObject(node, true);
    // The merged wall and trim each span the doorway. Keep the opening in their bounds.
    if ((node.name === "wall_joinery_pz" || node.name === "entry_trim") && left && right && openingTop !== undefined) {
      const leftSide = box.clone();
      const rightSide = box.clone();
      const header = box.clone();
      leftSide.max.x = left.x + left.halfX;
      rightSide.min.x = right.x - right.halfX;
      header.min.y = openingTop;
      bounds.push(leftSide, rightSide, header);
    } else if (node.name === "porch_joinery" && node.parent) {
      // Stairs and posts share a draw, so its full bounds fill otherwise empty porch space.
      for (const collider of readModelColliders(node.parent)) {
        if (collider.shape !== "box") continue;
        const { x, z, halfX, halfZ } = collider;
        bounds.push(new Box3(
          new Vector3(x - halfX, box.min.y, z - halfZ),
          new Vector3(x + halfX, box.max.y, z + halfZ),
        ));
      }
    } else {
      bounds.push(box);
    }
  });
  return bounds;
}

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
