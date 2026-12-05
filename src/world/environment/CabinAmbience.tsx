"use client";

import { useFrame } from "@react-three/fiber";
import { useLayoutEffect, useMemo } from "react";
import { DynamicDrawUsage, GLSL3, InstancedBufferAttribute, InstancedMesh, Matrix4, PlaneGeometry, ShaderMaterial, Sphere, Vector3 } from "three";
import { cabin } from "../layout/world";
import { ambientSpriteFragment, ambientSpriteVertex } from "../materials/ambientSprite.glsl";
import { atlasSampleUv, type Atlas } from "../materials/atlas";
import { advanceAmbience, ambientFrame, sampleButterfly, sampleSmoke, smokePuffs } from "./ambientMotion";

const swatches = ["stone_2", "paper_2", "mustard_3", "roof_2", "log_0"];
const count = smokePuffs + cabin.butterflies.length;

type Position = readonly [number, number, number];

function createSprites(atlas: Atlas, chimney: Vector3, origin: Position) {
  const geometry = new PlaneGeometry();
  const data = new InstancedBufferAttribute(new Float32Array(count * 2), 2).setUsage(DynamicDrawUsage);
  geometry.setAttribute("spriteData", data);
  const material = new ShaderMaterial({
    glslVersion: GLSL3, vertexShader: ambientSpriteVertex, fragmentShader: ambientSpriteFragment,
    uniforms: {
      atlasTexture: { value: atlas.texture },
      spriteSwatches: { value: swatches.map((name) => atlasSampleUv(atlas, name)) },
    },
  });
  const mesh = new InstancedMesh(geometry, material, count);
  mesh.instanceMatrix.setUsage(DynamicDrawUsage);
  // The billboards rotate in the shader. Bound their complete paths around the cabin.
  mesh.boundingSphere = new Sphere(new Vector3(...origin).add(new Vector3(0, 4, 0)), 12);
  mesh.renderOrder = 1;
  const matrix = new Matrix4();
  let time = 0;
  let frame = -1;
  let smokeFade = 0;

  return {
    mesh,
    update(delta: number, reduced: boolean, roofFade: number) {
      time = advanceAmbience(time, delta, reduced);
      const nextFrame = ambientFrame(time);
      if (nextFrame === frame && roofFade === smokeFade) return;
      frame = nextFrame;
      smokeFade = roofFade;

      for (let index = 0; index < smokePuffs; index++) {
        const { x, y, z, size, opacity } = sampleSmoke(frame, index);
        matrix.makeScale(size, size, 1).setPosition(chimney.x + x, chimney.y + y, chimney.z + z);
        mesh.setMatrixAt(index, matrix);
        data.setXY(index, 0, opacity * (1 - roofFade));
      }
      for (const [index, [x, y, z]] of cabin.butterflies.entries()) {
        const flight = sampleButterfly(frame, index);
        matrix.makeScale(0.64, 0.49, 1).setPosition(
          origin[0] + x + flight.x, origin[1] + y + flight.y, origin[2] + z + flight.z,
        );
        mesh.setMatrixAt(smokePuffs + index, matrix);
        data.setXY(smokePuffs + index, 1, flight.wings);
      }
      mesh.instanceMatrix.needsUpdate = data.needsUpdate = true;
    },
    dispose() {
      mesh.dispose();
      geometry.dispose();
      material.dispose();
    },
  };
}

export function CabinAmbience({ atlas, chimney, origin, reducedMotion, roofFade }: {
  atlas: Atlas;
  chimney: Vector3;
  origin: Position;
  reducedMotion: () => boolean;
  roofFade?: () => number;
}) {
  const sprites = useMemo(() => createSprites(atlas, chimney, origin), [atlas, chimney, origin]);
  useLayoutEffect(() => sprites.dispose, [sprites]);

  useFrame((_, delta) => {
    sprites.update(delta, reducedMotion(), roofFade?.() ?? 0);
  });

  return <primitive object={sprites.mesh} />;
}
