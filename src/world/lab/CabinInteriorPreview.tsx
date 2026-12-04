"use client";

import { useGLTF } from "@react-three/drei";
import { useThree } from "@react-three/fiber";
import { useLayoutEffect, useMemo } from "react";
import { Mesh, PerspectiveCamera, type Material, type Object3D, type Vector3 } from "three";
import { mergeModelGeometry } from "../assets/mergeModelGeometry";
import { dimetric, yawForView } from "../engine/cameraPresets";
import { cabin } from "../layout/world";
import { cameraFacingWalls } from "../locations/cabinCutaway";
import { LabCameraPan } from "./LabCameraPan";

const modelNames = [cabin.model, ...new Set(cabin.furnishings.map(({ model }) => model))];
const urls = modelNames.map((name) => `/assets/gen/models/${name}.glb`);
const walls = ["nx", "nz", "px", "pz"] as const;

export function CabinInteriorPreview({ view, material, focus, reducedMotion }: {
  view: number;
  material: Material;
  focus: Vector3;
  reducedMotion: () => boolean;
}) {
  const sources = useGLTF(urls, false);
  const camera = useThree((state) => state.camera);
  const room = useMemo(() => {
    const farWalls = walls.filter((wall) => !cameraFacingWalls(yawForView(view)).includes(wall));
    const shell = sources[0].scene;
    const floor = shell.getObjectByName("foundation_and_deck");
    if (!floor) throw new Error("The cabin model is missing its foundation and deck.");
    const parts: Mesh[] = [];
    function collect(node: Object3D) {
      if (node instanceof Mesh) parts.push(node);
    }

    shell.updateMatrixWorld(true);
    floor.traverse(collect);
    for (const wall of farWalls) shell.getObjectByName(`cut_wall_${wall}`)?.traverse(collect);
    // Near walls keep their bottom course, as they do in game.
    for (const wall of walls) shell.getObjectByName(`wall_base_${wall}`)?.traverse(collect);

    for (const { model, at, yaw, wall } of cabin.furnishings) {
      if (wall && !farWalls.includes(wall)) continue;
      const prop = sources[modelNames.indexOf(model)].scene.clone();
      prop.position.set(...at);
      prop.rotation.y = yaw ?? 0;
      prop.updateMatrixWorld(true);
      prop.traverse(collect);
    }
    const mesh = new Mesh(mergeModelGeometry(parts), material);
    mesh.castShadow = mesh.receiveShadow = true;
    return mesh;
  }, [material, sources, view]);
  useLayoutEffect(() => () => room.geometry.dispose(), [room]);
  useLayoutEffect(() => {
    const yaw = yawForView(view);
    const perspective = camera instanceof PerspectiveCamera;
    const elevation = perspective ? 0.07 : dimetric.elevationDeg * Math.PI / 180;
    const distance = perspective ? 11.5 : 14;
    const flat = distance * Math.cos(elevation);
    const [x, y, z] = cabin.interiorFocus;
    camera.position.set(x + flat * Math.sin(yaw), y + distance * Math.sin(elevation), z + flat * Math.cos(yaw));
    camera.lookAt(x, y, z);
    camera.updateMatrixWorld();
  }, [camera, view]);

  return (
    <>
      <primitive object={room} />
      <LabCameraPan focus={focus} reducedMotion={reducedMotion} />
    </>
  );
}
