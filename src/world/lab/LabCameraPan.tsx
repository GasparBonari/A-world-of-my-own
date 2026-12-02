"use client";

import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import type { Vector3 } from "three";
import { bufferToWorld } from "../engine/pixelMath";

const panSpeed = 0.45;
const arrowKeys = ["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"];

export function LabCameraPan({ focus, reducedMotion }: { focus: Vector3; reducedMotion: () => boolean }) {
  const camera = useThree((state) => state.camera);
  const canvas = useThree((state) => state.gl.domElement);
  const keys = useMemo(() => new Set<string>(), []);
  const pendingStep = useRef({ x: 0, y: 0 });

  useEffect(() => {
    let drag: { id: number; x: number; y: number } | undefined;

    function keyDown(event: KeyboardEvent) {
      if (event.target instanceof HTMLSelectElement) return;
      if (!arrowKeys.includes(event.key) || event.altKey || event.ctrlKey || event.metaKey) return;
      event.preventDefault();
      keys.add(event.key);
      if (event.repeat || !reducedMotion()) return;

      pendingStep.current.x += Number(event.key === "ArrowRight") - Number(event.key === "ArrowLeft");
      pendingStep.current.y += Number(event.key === "ArrowUp") - Number(event.key === "ArrowDown");
    }

    function keyUp(event: KeyboardEvent) {
      keys.delete(event.key);
    }

    function clearInput() {
      keys.clear();
      pendingStep.current.x = 0;
      pendingStep.current.y = 0;
      drag = undefined;
    }

    function pointerDown(event: PointerEvent) {
      if (!event.isPrimary || event.button !== 0) return;
      drag = { id: event.pointerId, x: event.clientX, y: event.clientY };
      canvas.setPointerCapture(event.pointerId);
    }

    function pointerMove(event: PointerEvent) {
      if (drag?.id !== event.pointerId) return;
      camera.translateX((drag.x - event.clientX) / 48);
      camera.translateY((event.clientY - drag.y) / 48);
      drag.x = event.clientX;
      drag.y = event.clientY;
    }

    function pointerEnd(event: PointerEvent) {
      if (drag?.id === event.pointerId) drag = undefined;
    }

    window.addEventListener("keydown", keyDown);
    window.addEventListener("keyup", keyUp);
    window.addEventListener("blur", clearInput);
    canvas.addEventListener("pointerdown", pointerDown);
    canvas.addEventListener("pointermove", pointerMove);
    canvas.addEventListener("lostpointercapture", pointerEnd);
    return () => {
      clearInput();
      window.removeEventListener("keydown", keyDown);
      window.removeEventListener("keyup", keyUp);
      window.removeEventListener("blur", clearInput);
      canvas.removeEventListener("pointerdown", pointerDown);
      canvas.removeEventListener("pointermove", pointerMove);
      canvas.removeEventListener("lostpointercapture", pointerEnd);
    };
  }, [camera, canvas, keys, reducedMotion]);

  useFrame((_, delta) => {
    if (reducedMotion()) {
      camera.translateX(bufferToWorld(pendingStep.current.x));
      camera.translateY(bufferToWorld(pendingStep.current.y));
    } else if (keys.size > 0) {
      const x = Number(keys.has("ArrowRight")) - Number(keys.has("ArrowLeft"));
      const y = Number(keys.has("ArrowUp")) - Number(keys.has("ArrowDown"));
      const distance = panSpeed * Math.min(delta, 0.05) / (Math.hypot(x, y) || 1);
      camera.translateX(x * distance);
      camera.translateY(y * distance);
    }
    pendingStep.current.x = 0;
    pendingStep.current.y = 0;

    // The lab pans parallel to its image plane and starts out looking at the origin.
    camera.getWorldDirection(focus);
    focus.multiplyScalar(-camera.position.dot(focus)).add(camera.position);
  }, -2);

  return null;
}
