"use client";

import { lazy, Suspense, useLayoutEffect, useMemo } from "react";
import type { PerspectiveCamera } from "three";
import { useGameStore } from "../state/gameStore";
import { useUiStore } from "../state/uiStore";
import { inPlaceGames, useWorldStore } from "../state/worldStore";
import type { QualityTier } from "../world/engine/quality";
import type { Stage as StageView } from "../world/engine/stage";
import type { GameKit } from "../world/gameKit";
import type { SurfSite } from "../world/locations/beach";
import type { GameId } from "./core/session";

export type GameProps = { kit: GameKit; camera: PerspectiveCamera; quality: QualityTier; reducedMotion: () => boolean };

// Each game is its own chunk with its own budget line.
const SurfGame = lazy(() => import("./surf/SurfGame").then((module) => ({ default: module.SurfGame })));
const SnowboardGame = lazy(() => import("./snowboard/SnowboardGame").then((module) => ({ default: module.SnowboardGame })));
// As far as the island's Explore camera sees, so the sky and its clouds draw the same.
const cameraFar = 480;

/** Waits for the game's assets in its Suspense boundary before opening the session. */
function BeginGame({ kit, game, stage }: { kit: GameKit; game: GameId; stage?: StageView }) {
  const invalidate = kit.useThree((state) => state.invalidate);
  useLayoutEffect(() => {
    const hide = stage && kit.showStage(stage);
    useGameStore.getState().send({ type: "open", game });
    invalidate();
    return () => {
      hide?.();
      invalidate();
    };
  }, [kit, game, stage, invalidate]);

  kit.useSceneFrame((_, delta) => {
    const { session, send } = useGameStore.getState();
    if (session?.phase === "countdown") send({ type: "tick", elapsedMs: Math.min(delta, 0.1) * 1000 });
  });
  return null;
}

function SnowboardStage({ kit, quality, reducedMotion }: Omit<GameProps, "camera">) {
  const stage = useMemo(() => {
    const scene = new kit.Scene();
    scene.visible = false;
    return { scene, camera: new kit.PerspectiveCamera(50, 1, 0.3, cameraFar) };
  }, [kit]);

  return (
    <primitive object={stage.scene}>
      <kit.StageScope value={stage}>
        <Suspense>
          <SnowboardGame kit={kit} camera={stage.camera} quality={quality} reducedMotion={reducedMotion} />
          <BeginGame kit={kit} game="snowboard" stage={stage} />
        </Suspense>
      </kit.StageScope>
    </primitive>
  );
}

/**
 * Games share the island's canvas and pipeline. Surfing draws in the island scene,
 * and snowboarding pauses the island while its own stage is shown.
 */
export function GameScene({ kit, game, quality, reducedMotion, surfSite }: {
  kit: GameKit;
  game: GameId;
  quality: QualityTier;
  reducedMotion: () => boolean;
  surfSite?: SurfSite;
}) {
  const { x, z, facing } = surfSite?.rack ?? {};

  useLayoutEffect(() => {
    const listeners = new AbortController();
    // A panel, Settings or a hidden tab pauses the run, and the overlay offers Resume afterwards.
    function interrupt() {
      const { session, send } = useGameStore.getState();
      const { panel, settingsOpen } = useUiStore.getState();
      const running = session?.phase === "playing" || session?.phase === "countdown";
      if (running && (panel || settingsOpen || document.hidden)) send({ type: "pause" });
    }
    const unsubscribeGame = useGameStore.subscribe(({ session }, previous) => {
      if (!session && previous.session) {
        const returnTo = x === undefined || z === undefined || facing === undefined ? undefined : { id: "beach", at: { x, z, facing } } as const;
        useWorldStore.getState().endGame(returnTo);
      }
      if (session?.phase !== previous.session?.phase) interrupt();
    });
    const unsubscribeUi = useUiStore.subscribe(interrupt);
    document.addEventListener("visibilitychange", interrupt, { signal: listeners.signal });
    interrupt();
    return () => {
      listeners.abort();
      unsubscribeUi();
      unsubscribeGame();
      useGameStore.getState().send({ type: "leave" });
    };
  }, [x, z, facing]);

  if (!inPlaceGames.has(game)) return <SnowboardStage kit={kit} quality={quality} reducedMotion={reducedMotion} />;
  if (!surfSite) return null;
  return <Suspense>
    <SurfGame kit={kit} site={surfSite} reducedMotion={reducedMotion} />
    <BeginGame kit={kit} game={game} />
  </Suspense>;
}
