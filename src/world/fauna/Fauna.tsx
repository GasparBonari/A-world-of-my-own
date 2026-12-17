"use client";

import { useLayoutEffect, useRef } from "react";
import { BatchedMesh, Mesh, Object3D, type Group, type Material } from "three";
import { usePlayerStore } from "../../state/playerStore";
import { mergeModelGeometry } from "../assets/mergeModelGeometry";
import { useWorldModels } from "../assets/useWorldModels";
import type { QualityTier } from "../engine/quality";
import { advanceAmbience, ambientFrame } from "../environment/ambientMotion";
import { faunaPopulations, seaTraffic } from "../layout/world";
import { createAnimal, sampleAnimalPose, stepAnimal } from "./behaviour";
import { useSceneFrame } from "../engine/stage";

const populations = [...faunaPopulations, ...seaTraffic];
const models = [...new Set(populations.flatMap(({ poses }) => poses))];
const urls = models.map((name) => `/assets/gen/models/${name}.glb`);

function prepareFauna(files: ReturnType<typeof useWorldModels>, material: Material) {
  const geometries = files.map(({ scene }) => {
    scene.updateMatrixWorld(true);
    const meshes: Mesh[] = [];
    scene.traverse((object) => { if (object instanceof Mesh) meshes.push(object); });
    return mergeModelGeometry(meshes);
  });
  const count = populations.reduce((sum, { zones }) => sum + zones.length, 0);
  const mesh = new BatchedMesh(count,
    geometries.reduce((sum, geometry) => sum + geometry.attributes.position.count, 0),
    geometries.reduce((sum, geometry) => sum + (geometry.index?.count ?? 0), 0),
    material);
  mesh.name = "fauna";
  mesh.receiveShadow = true;
  // The aggregate bound would go stale as they wander. BatchedMesh culls each animal itself.
  mesh.frustumCulled = false;
  mesh.sortObjects = false;
  const frames = new Map(geometries.map((geometry, index) => {
    const id = mesh.addGeometry(geometry);
    geometry.dispose();
    return [models[index], id] as const;
  }));
  const animals = populations.flatMap(({ poses, motion, zones, lowCount = 1 }, population) => {
    const geometryIds = poses.map((name) => frames.get(name)!);
    return zones.map((zone, index) => ({
      id: mesh.addInstance(geometryIds[0]), poses: geometryIds, zone, motion,
      state: createAnimal(zone, population * 127 + (index + 1) * 31),
      onLow: index < lowCount,
    }));
  });
  return { mesh, animals, transform: new Object3D(), time: 0, frame: -1 };
}

function updateFauna(current: ReturnType<typeof prepareFauna>, delta: number, reduced: boolean,
  heightAt: (x: number, z: number) => number) {
  current.time = advanceAmbience(current.time, delta, reduced);
  const frame = ambientFrame(current.time);
  if (frame === current.frame) return;
  const player = usePlayerStore.getState().position;
  const { mesh, transform } = current;
  for (const animal of current.animals) {
    const { id, poses, zone, motion } = animal;
    const before = animal.state.position;
    if (current.frame >= 0) {
      animal.state = stepAnimal(animal.state, zone, motion, zone.height ?? heightAt(before.x, before.z), player);
    }
    const { position: { x, z }, yaw, gait } = animal.state;
    const pose = sampleAnimalPose(gait, poses.length, motion.arc);
    transform.position.set(x, (zone.height ?? heightAt(x, z)) + pose.lift, z);
    transform.rotation.set(pose.pitch, yaw + (motion.yawOffset ?? 0), 0, "YXZ");
    transform.updateMatrix();
    mesh.setMatrixAt(id, transform.matrix);
    mesh.setGeometryIdAt(id, poses[pose.frame]);
  }
  current.frame = frame;
}

export function Fauna({ material, heightAt, quality, reducedMotion }: {
  material: Material;
  heightAt: (x: number, z: number) => number;
  quality: QualityTier;
  reducedMotion: () => boolean;
}) {
  const files = useWorldModels(urls);
  const group = useRef<Group>(null);
  const batch = useRef<ReturnType<typeof prepareFauna>>(null);

  useLayoutEffect(() => {
    const parent = group.current!;
    const prepared = prepareFauna(files, material);
    batch.current = prepared;
    parent.add(prepared.mesh);
    return () => {
      batch.current = null;
      parent.remove(prepared.mesh);
      prepared.mesh.dispose();
    };
  }, [files, material]);

  useLayoutEffect(() => {
    if (!batch.current) return;
    const { mesh, animals } = batch.current;
    for (const { id, onLow } of animals) mesh.setVisibleAt(id, quality !== "low" || onLow);
  }, [files, material, quality]);

  useSceneFrame((_, delta) => {
    if (batch.current) updateFauna(batch.current, delta, reducedMotion(), heightAt);
  });

  return <group ref={group} />;
}
