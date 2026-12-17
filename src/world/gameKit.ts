import { useThree } from "@react-three/fiber";
import { BufferGeometry, Float32BufferAttribute, Mesh, PerspectiveCamera, Scene, ShaderMaterial, Vector3 } from "three";
import { mergeModelGeometry } from "./assets/mergeModelGeometry";
import { useWorldModels } from "./assets/useWorldModels";
import { showStage, StageScope, useSceneFrame } from "./engine/stage";
import { Sky } from "./environment/Sky";
import { Sun } from "./environment/Sun";
import { goldenHour } from "./environment/timeOfDay";
import { useAtlas } from "./materials/atlas";
import { createWorldMaterial } from "./materials/worldMaterial";
import { createCharacter } from "./player/character";
import { usePlayerStore } from "../state/playerStore";

/**
 * Everything a game takes from the world chunk, handed to `GameScene` at
 * runtime (D107). A game chunk that imported these modules itself would make
 * Turbopack split the world chunk around them, which costs every visitor
 * about 5 KB gzipped. Games import their types only; add a value here when a
 * game needs one, and prefer what the world already ships.
 */
export const gameKit = {
  useThree, useSceneFrame, StageScope, showStage,
  BufferGeometry, Float32BufferAttribute, PerspectiveCamera, Scene, ShaderMaterial, Vector3,
  Sky, Sun, goldenHour, useAtlas, createWorldMaterial,
  Mesh, mergeModelGeometry, useWorldModels, createCharacter, usePlayerStore,
};

export type GameKit = typeof gameKit;
