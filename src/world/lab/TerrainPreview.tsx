"use client";

import { useThree } from "@react-three/fiber";
import { useLayoutEffect, useMemo } from "react";
import { PerspectiveCamera, Vector3, type Material } from "three";
import { dimetric, yawForView } from "../engine/cameraPresets";
import { goldenHour } from "../environment/timeOfDay";
import type { Atlas } from "../materials/atlas";
import { createAtlasGeometry } from "../materials/atlasGeometry";
import { bakeHeightField } from "../terrain/heightField";
import { islandDef } from "../terrain/islandDef";
import { Terrain } from "../terrain/Terrain";
import { LabCameraPan } from "./LabCameraPan";

const seaRadius = islandDef.gridRadius * 5;

export function TerrainPreview({ atlas, focus, material, overview, view, reducedMotion }: {
  atlas: Atlas;
  focus: Vector3;
  material: Material;
  overview: boolean;
  view: number;
  reducedMotion: () => boolean;
}) {
  const camera = useThree((state) => state.camera);
  const field = useMemo(() => bakeHeightField(islandDef), []);
  const seaLevel = useMemo(() => createAtlasGeometry(atlas, [
    { points: [[-seaRadius, 0, -seaRadius], [-seaRadius, 0, seaRadius], [seaRadius, 0, -seaRadius]], cell: "water_0" },
    { points: [[seaRadius, 0, -seaRadius], [-seaRadius, 0, seaRadius], [seaRadius, 0, seaRadius]], cell: "water_0" },
  ]), [atlas]);
  useLayoutEffect(() => () => seaLevel.dispose(), [seaLevel]);
  useLayoutEffect(() => {
    if (camera instanceof PerspectiveCamera) {
      const [x, z] = islandDef.beach.arrival;
      camera.position.set(x, field.surfaceHeightAt(x, z) + 1.65, z);
      focus.set(15, 7, 64);
    } else {
      const yaw = yawForView(view);
      const elevation = dimetric.elevationDeg * Math.PI / 180;
      // Frame the link between the beach and the cabin plateau at the game scale.
      if (overview) focus.set(0, 12, 0);
      else focus.set(19, 5, 76);
      camera.position.copy(focus).add(new Vector3(
        Math.sin(yaw) * Math.cos(elevation),
        Math.sin(elevation),
        Math.cos(yaw) * Math.cos(elevation),
      ).multiplyScalar(350));
    }
    camera.lookAt(focus);
  }, [camera, field, focus, overview, view]);

  return (
    <>
      <mesh geometry={seaLevel} material={material} />
      <Terrain atlas={atlas} field={field} definition={islandDef} preset={goldenHour} />
      {!overview && !(camera instanceof PerspectiveCamera) && <LabCameraPan reducedMotion={reducedMotion} />}
    </>
  );
}
