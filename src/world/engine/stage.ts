import { useFrame } from "@react-three/fiber";
import { createContext, useContext } from "react";
import type { OrthographicCamera, PerspectiveCamera, Scene } from "three";

/** A scene the pipeline draws in place of the island, such as a game (8.3). */
export type Stage = { scene: Scene; camera: PerspectiveCamera | OrthographicCamera };

let shown: Stage | null = null;

export const activeStage = () => shown;

export function showStage(stage: Stage) {
  shown = stage;
  stage.scene.visible = true;
  return () => {
    stage.scene.visible = false;
    if (shown === stage) shown = null;
  };
}

/** Marks a stage's content. Outside one, content belongs to the island. */
export const StageScope = createContext<Stage | null>(null);

/**
 * `useFrame` for scene content: it runs only while its own scene is drawn,
 * so the island holds its state during a game. Stage content sees the
 * stage's scene and camera in place of the island's.
 */
export function useSceneFrame(callback: Parameters<typeof useFrame>[0], priority?: number) {
  const own = useContext(StageScope);
  useFrame((state, delta, frame) => {
    if (shown === own) callback(own ? { ...state, ...own } : state, delta, frame);
  }, priority);
}
