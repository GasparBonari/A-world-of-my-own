"use client";

import { useFrame, useThree } from "@react-three/fiber";
import { useLayoutEffect, useMemo, useRef } from "react";
import { Color, Fog, PerspectiveCamera, Vector3 } from "three";
import palette from "../../art/palette/palette.json";
import { useWorldModels } from "./assets/useWorldModels";
import { createColliderIndex } from "./collision/colliders";
import { CameraRig } from "./engine/CameraRig";
import { bindInput, type WorldInput } from "./engine/input";
import type { InputIntent } from "./engine/inputIntent";
import { qualityTiers, type QualityTier } from "./engine/quality";
import { Sun } from "./environment/Sun";
import { goldenHour } from "./environment/timeOfDay";
import { beach, cabin, cabinDecorationModels, islandGround, islandSpawn, placeLandmarkPlants, scatterFootprints } from "./layout/world";
import { Beach, prepareBeach } from "./locations/Beach";
import { Cabin, prepareCabin } from "./locations/Cabin";
import { useAtlas } from "./materials/atlas";
import { createWorldMaterial } from "./materials/worldMaterial";
import { Player } from "./player/Player";
import { InstancedProps } from "./props/InstancedProps";
import { bakeHeightField } from "./terrain/heightField";
import { islandDef } from "./terrain/islandDef";
import { buildScatter } from "./terrain/scatter";
import { Terrain } from "./terrain/Terrain";
import { Ocean } from "./water/Ocean";

const urls = [cabin.model, beach.model, "character", ...cabinDecorationModels].map((name) => `/assets/gen/models/${name}.glb`);

export function IslandScene({ quality, reducedMotion, overview, atCabin, onInput }: {
  quality: QualityTier;
  reducedMotion: () => boolean;
  overview?: boolean;
  atCabin?: boolean;
  onInput?: (intent: InputIntent) => void;
}) {
  const canvas = useThree((state) => state.gl.domElement);
  const input = useRef<WorldInput>(null);
  useLayoutEffect(() => {
    const binding = bindInput(canvas);
    input.current = binding;
    return () => {
      input.current = null;
      binding.dispose();
    };
  }, [canvas]);

  const atlas = useAtlas();
  const files = useWorldModels(urls);
  const [cabinFile, beachFile, characterFile] = files;
  const field = useMemo(() => bakeHeightField(islandDef), []);
  const material = useMemo(() => createWorldMaterial(atlas, { swatch: "sky_3" }), [atlas]);
  const locations = useMemo(() => ({
    cabin: prepareCabin(cabinFile.scene, files.slice(3).map(({ scene }) => scene), material),
    beach: prepareBeach(beachFile.scene, material, field),
  }), [cabinFile, beachFile, files, material, field]);
  useLayoutEffect(() => () => material.dispose(), [material]);
  useLayoutEffect(() => () => {
    locations.cabin.exterior.geometry.dispose();
    locations.beach.gear.geometry.dispose();
  }, [locations]);

  const placements = useMemo(() => {
    const landmarkPlants = placeLandmarkPlants(field);
    return [
      ...landmarkPlants,
      ...buildScatter(islandDef, field, [
        ...locations.cabin.colliders,
        ...locations.beach.colliders,
        ...scatterFootprints(landmarkPlants, 1),
      ]),
    ];
  }, [field, locations]);
  const spawn = useMemo(() => islandSpawn(field, atCabin), [field, atCabin]);
  const density = qualityTiers[quality].scatterDensity;
  const world = useMemo(() => ({
    sampleGround: islandGround(field),
    nearby: createColliderIndex([
      ...locations.cabin.colliders,
      ...locations.beach.colliders,
      ...scatterFootprints(placements, density),
    ]),
  }), [field, locations, placements, density]);

  const focus = useMemo(() => new Vector3(), []);
  const panOffset = useMemo(() => new Vector3(), []);
  const framing = useMemo(() => {
    const { x, y, z } = spawn.position;
    if (overview) return new Vector3(-x, 12 - y, -z);
    return atCabin ? new Vector3(-1, 2.8, -5.8) : new Vector3(-1.5, 1.8, -1.5);
  }, [atCabin, overview, spawn]);
  const backdrop = useMemo(() => new Color(palette.paper[3]), []);
  const fog = useMemo(() => new Fog(palette.sky[3], 24, qualityTiers[quality].exploreFogFar), [quality]);
  useFrame(({ camera, scene }) => {
    const explore = camera instanceof PerspectiveCamera;
    scene.background = explore ? null : backdrop;
    scene.fog = explore ? fog : null;
  }, -1);

  return (
    <>
      <Sun preset={goldenHour} focus={focus} />
      <Terrain atlas={atlas} field={field} definition={islandDef} preset={goldenHour} />
      <Ocean atlas={atlas} field={field} quality={quality} reducedMotion={reducedMotion} />
      <InstancedProps atlas={atlas} placements={placements} preset={goldenHour} quality={quality}
        reducedMotion={reducedMotion} fadeNearPlayer />
      <Cabin exterior={locations.cabin.exterior} />
      <Beach gear={locations.beach.gear} />
      <Player scene={characterFile.scene} material={material} spawn={spawn} world={world}
        reducedMotion={reducedMotion} input={input} onInput={onInput} />
      <CameraRig focus={focus} framingOffset={framing} panOffset={panOffset} reducedMotion={reducedMotion}
        distance={overview ? 350 : undefined}
        explore={{
          buildings: locations.cabin.buildings,
          heightAt: (x, z) => Math.max(0, field.surfaceHeightAt(x, z)),
          input,
        }} />
    </>
  );
}
