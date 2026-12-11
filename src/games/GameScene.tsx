"use client";

import { lazy, Suspense, useLayoutEffect, useMemo, type ComponentType } from "react";
import type { PerspectiveCamera } from "three";
import { useGameStore } from "../state/gameStore";
import { useUiStore } from "../state/uiStore";
import { useWorldStore } from "../state/worldStore";
import type { QualityTier } from "../world/engine/quality";
import type { Stage as StageView } from "../world/engine/stage";
import type { GameKit } from "../world/gameKit";
import type { GameId } from "./core/session";

export type GameProps = { kit: GameKit; camera: PerspectiveCamera; quality: QualityTier; reducedMotion: () => boolean };

// Each game is its own chunk with its own budget line.
const StubGame = lazy(() => import("./stub/StubGame").then((module) => ({ default: module.StubGame })));
const SnowboardGame = lazy(() => import("./snowboard/SnowboardGame").then((module) => ({ default: module.SnowboardGame })));
const games: Record<GameId, ComponentType<GameProps>> = { snowboard: SnowboardGame, surf: StubGame };
// As far as the island's Explore camera sees, so the sky and its clouds draw the same.
const cameraFar = 480;

/** Mounts once the game's assets have loaded, so the swap shows a finished scene. */
function Stage({ kit, game, stage }: { kit: GameKit; game: GameId; stage: StageView }) {
  const invalidate = kit.useThree((state) => state.invalidate);
  useLayoutEffect(() => {
    const hide = kit.showStage(stage);
    useGameStore.getState().send({ type: "open", game });
    invalidate();
    return () => {
      hide();
      invalidate();
    };
  }, [kit, game, stage, invalidate]);

  kit.useSceneFrame((_, delta) => {
    const { session, send } = useGameStore.getState();
    if (session?.phase === "countdown") send({ type: "tick", elapsedMs: Math.min(delta, 0.1) * 1000 });
  });
  return null;
}

/**
 * The game host (8.3): draws a game in the island's canvas and pipeline. The
 * island stays mounted and holds its frame callbacks while the stage is shown.
 */
export function GameScene({ kit, game, quality, reducedMotion }: {
  kit: GameKit;
  game: GameId;
  quality: QualityTier;
  reducedMotion: () => boolean;
}) {
  const stage = useMemo(() => {
    const scene = new kit.Scene();
    // A child of the island's scene, drawn only while shown.
    scene.visible = false;
    return { scene, camera: new kit.PerspectiveCamera(50, 1, 0.3, cameraFar) };
  }, [kit]);
  const Game = games[game];

  useLayoutEffect(() => {
    const listeners = new AbortController();
    // Back to the island from the overlay hands the canvas back.
    const unsubscribeGame = useGameStore.subscribe(({ session }, previous) => {
      if (!session && previous.session) useWorldStore.getState().endGame();
    });
    // A panel, Settings or a hidden tab pauses the run, and the overlay offers Resume afterwards.
    function interrupt() {
      const { session, send } = useGameStore.getState();
      const { panel, settingsOpen } = useUiStore.getState();
      const running = session?.phase === "playing" || session?.phase === "countdown";
      if (running && (panel || settingsOpen || document.hidden)) send({ type: "pause" });
    }
    const unsubscribeUi = useUiStore.subscribe(interrupt);
    document.addEventListener("visibilitychange", interrupt, { signal: listeners.signal });
    return () => {
      listeners.abort();
      unsubscribeUi();
      unsubscribeGame();
      useGameStore.getState().send({ type: "leave" });
    };
  }, []);

  return (
    <primitive object={stage.scene}>
      <kit.StageScope value={stage}>
        <Suspense fallback={null}>
          <Game kit={kit} camera={stage.camera} quality={quality} reducedMotion={reducedMotion} />
          <Stage kit={kit} game={game} stage={stage} />
        </Suspense>
      </kit.StageScope>
    </primitive>
  );
}
