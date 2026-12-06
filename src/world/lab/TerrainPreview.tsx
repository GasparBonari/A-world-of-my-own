"use client";

import { useThree } from "@react-three/fiber";
import { useLayoutEffect, useMemo } from "react";
import { PerspectiveCamera, Vector3 } from "three";
import { dimetric, yawForView } from "../engine/cameraPresets";
import type { QualityTier } from "../engine/quality";
import { Sky } from "../environment/Sky";
import { goldenHour } from "../environment/timeOfDay";
import type { Atlas } from "../materials/atlas";
import { InstancedProps } from "../props/InstancedProps";
import { bakeHeightField } from "../terrain/heightField";
import { islandDef } from "../terrain/islandDef";
import { plantRiverBanks } from "../terrain/riverBanks";
import { buildScatter } from "../terrain/scatter";
import { Terrain } from "../terrain/Terrain";
import { createRivers } from "../terrain/river";
import { Ocean } from "../water/Ocean";
import { River } from "../water/River";
import { LabCameraPan } from "./LabCameraPan";

export function TerrainPreview({ atlas, focus, overview, shore, quality, view, reducedMotion }: {
  atlas: Atlas;
  focus: Vector3;
  overview: boolean;
  shore: boolean;
  quality: QualityTier;
  view: number;
  reducedMotion: () => boolean;
}) {
  const camera = useThree((state) => state.camera);
  const field = useMemo(() => bakeHeightField(islandDef), []);
  const scatter = useMemo(() => {
    const banks = plantRiverBanks(islandDef, field);
    return [...banks, ...buildScatter(islandDef, field)].sort((a, b) => a.rank - b.rank);
  }, [field]);
  const rivers = useMemo(() => createRivers(islandDef.rivers), []);
  useLayoutEffect(() => {
    if (camera instanceof PerspectiveCamera) {
      const [x, z] = shore ? [8, 115] : islandDef.beach.arrival;
      camera.position.set(x, field.surfaceHeightAt(x, z) + 1.65, z);
      if (shore) focus.set(-9, 0.2, 125);
      else focus.set(15, 7, 64);
    } else {
      const yaw = yawForView(view);
      const elevation = dimetric.elevationDeg * Math.PI / 180;
      // Frame the link between the beach and the cabin plateau at the game scale.
      if (overview) focus.set(0, 12, 0);
      else if (shore) focus.set(8, 0, 119);
      else focus.set(19, 5, 76);
      camera.position.copy(focus).add(new Vector3(
        Math.sin(yaw) * Math.cos(elevation),
        Math.sin(elevation),
        Math.cos(yaw) * Math.cos(elevation),
      ).multiplyScalar(350));
    }
    camera.lookAt(focus);
  }, [camera, field, focus, overview, shore, view]);

  return (
    <>
      <Sky atlas={atlas} preset={goldenHour} quality={quality} reducedMotion={reducedMotion} />
      <Ocean atlas={atlas} field={field} preset={goldenHour} quality={quality} reducedMotion={reducedMotion} />
      <Terrain atlas={atlas} field={field} definition={islandDef} preset={goldenHour} />
      <River atlas={atlas} field={field} rivers={rivers} preset={goldenHour} quality={quality} reducedMotion={reducedMotion} />
      <InstancedProps atlas={atlas} placements={scatter} preset={goldenHour} quality={quality} reducedMotion={reducedMotion}
        snowLine={islandDef.peak.snowLine} />
      {!overview && !(camera instanceof PerspectiveCamera) && <LabCameraPan reducedMotion={reducedMotion} />}
    </>
  );
}
