"use client";

import dynamic from "next/dynamic";

/** The overlay and the game store download with the game, never with the page (8.3). */
export const LazyGameOverlay = dynamic(() => import("./GameOverlay").then((module) => module.GameOverlay), { ssr: false });
