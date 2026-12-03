"use client";

import { useGLTF } from "@react-three/drei";
import { useLayoutEffect, useMemo } from "react";
import { Float32BufferAttribute, Mesh, type BufferGeometry, type Material, type Vector3 } from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { loadModel } from "../assets/loadModel";
import type { Atlas } from "../materials/atlas";
import { createAtlasGeometry, type AtlasFace, type Point3 } from "../materials/atlasGeometry";
import { createOceanV1 } from "../water/oceanV1";
import { DioramaCamera } from "./DioramaCamera";
import { dioramaHeight, shore, terrainFaces } from "./dioramaTerrain";

const cabinPosition = [0, 1.65, -2.05] as const;
const character = [2.78, 4.65] as const;

const models = [
  "cabin", "tree_pine", "tree_broadleaf", "palm", "rock", "character_placeholder",
  "bush", "bush_flowers_red", "bush_flowers_gold",
];
const placements = [
  ["tree_pine", -7.3, -7.75, 1.12, 0.3],
  ["tree_pine", -4.1, -8.65, 0.89, -0.5],
  ["tree_pine", 3.75, -9.05, 0.98, 1.4],
  ["tree_broadleaf", -8.0, -3.2, 1.08, -0.3],
  ["tree_broadleaf", 0.0, -8.0, 0.88, 2.4],
  ["tree_broadleaf", 7.7, -5.3, 0.98, 0.72],
  ["palm", -6.25, 7.85, 0.84, 0.8],
  ["palm", 10.1, 6.7, 0.78, 0.7],
  ["rock", 6.9, 6.95, 1.08, 0.7],
  ["rock", -9.15, 8.9, 0.91, -0.8],
  ["character_placeholder", ...character, 1, 0.62],
  ["bush_flowers_red", -3.7, 2.7, 1.05, 0.4],
  ["bush", 5.4, 1.9, 1.1, 1.2],
  ["bush_flowers_gold", -0.2, 5.5, 0.9, 2.1],
  ["bush_flowers_red", 4.5, 6.1, 0.95, -0.6],
  ["bush", 5.7, 7.7, 1.0, 0.3],
  ["bush", -6.6, 1.4, 1.15, 2.6],
  ["bush_flowers_gold", -5.3, 4.9, 1.0, -1.1],
  ["bush", -2.2, -6.5, 1.1, 0.9],
  ["bush_flowers_red", 4.9, -6.3, 1.0, 1.7],
] as const;

function mergeStaticModels(meshes: readonly Mesh[]) {
  const sources = meshes.map((mesh) => {
    const geometry = mesh.geometry.clone();
    // Decode the normalized GLB attributes before baking metre-scale transforms.
    for (const name of ["position", "normal"]) {
      const attribute = geometry.getAttribute(name);
      const values = Array.from({ length: attribute.count }, (_, index) =>
        [attribute.getX(index), attribute.getY(index), attribute.getZ(index)],
      ).flat();
      geometry.setAttribute(name, new Float32BufferAttribute(values, 3));
    }
    return geometry.applyMatrix4(mesh.matrixWorld);
  });
  const result = mergeGeometries(sources);
  sources.forEach((source) => source.dispose());
  if (!result) throw new Error("Diorama meshes have incompatible geometry.");
  return result;
}

function meadowDetails() {
  const faces: AtlasFace[] = [];
  let seed = 1207;
  function random() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  }

  for (const [centerX, centerZ] of [[-5.8, 3.75], [-3.6, 6.15], [0.28, 7.15], [3.8, 6.1], [6.8, 4.27], [7, 0.02], [-7.3, -0.2], [-3, -7.2], [6.1, -7.2], [-7, 6.0]]) {
    for (let index = 0; index < 15; index++) {
      const x = centerX + (random() - 0.5) * 2.45;
      const z = centerZ + (random() - 0.5) * 1.85;
      const y = dioramaHeight(x, z) - 0.035;
      const height = 0.17 + (index % 4) * 0.048;
      const tuft: [Point3, Point3, Point3] = [[x - 0.11, y, z], [x + 0.12, y, z + 0.09], [x + 0.13, y + height, z + 0.06]];
      const cell = index % 4 === 1 ? "grass_1" : "grass_3";
      faces.push({ points: tuft, cell }, { points: [tuft[0], tuft[2], tuft[1]], cell });

      if (index % 4 === 0) {
        const bloom: [Point3, Point3, Point3] = [
          [x, y + height - 0.035, z + 0.03], [x + 0.25, y + height + 0.03, z + 0.025],
          [x + 0.13, y + height + 0.12, z + 0.11],
        ];
        const flower = index % 8 === 0 ? "roof_3" : "paper_3";
        faces.push({ points: bloom, cell: flower }, { points: [bloom[0], bloom[2], bloom[1]], cell: flower });
      }
    }
  }

  return faces;
}

type DioramaProps = {
  atlas: Atlas;
  material: Material;
  focus: Vector3;
  view: number;
  reducedMotion: () => boolean;
};

export function Diorama({ atlas, material, focus, view, reducedMotion }: DioramaProps) {
  const files = useGLTF(models.map((name) => `/assets/gen/models/${name}.glb`), false);
  const cabin = useMemo(() => {
    const model = loadModel(files[0].scene, material);
    model.position.set(...cabinPosition);
    model.traverse((node) => {
      if (node instanceof Mesh) node.castShadow = node.receiveShadow = true;
    });
    model.updateMatrixWorld(true);
    return model;
  }, [files, material]);
  const geometry = useMemo(() => {
    const meshes: Mesh[] = [];
    for (const [name, x, z, scale, rotation] of placements) {
      const instance = files[models.indexOf(name)].scene.clone();
      instance.position.set(x, dioramaHeight(x, z) - (name === "character_placeholder" ? 0 : 0.15), z);
      instance.scale.setScalar(scale);
      instance.rotation.y = rotation;
      instance.updateMatrixWorld(true);
      instance.traverse((object) => {
        if (object instanceof Mesh) meshes.push(object);
      });
    }
    return {
      props: mergeStaticModels(meshes),
      ground: createAtlasGeometry(atlas, [...terrainFaces, ...meadowDetails()]),
      water: createOceanV1(atlas, shore),
    } satisfies Record<string, BufferGeometry>;
  }, [atlas, files]);
  useLayoutEffect(() => () => {
    Object.values(geometry).forEach((part) => part.dispose());
  }, [geometry]);

  return (
    <>
      <primitive object={cabin} />
      <mesh geometry={geometry.props} material={material} castShadow receiveShadow />
      <mesh geometry={geometry.ground} material={material} castShadow receiveShadow />
      <mesh geometry={geometry.water} material={material} receiveShadow />
      <DioramaCamera
        cabin={cabin}
        character={character}
        focus={focus}
        view={view}
        reducedMotion={reducedMotion}
      />
    </>
  );
}
