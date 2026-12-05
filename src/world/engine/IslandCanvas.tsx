"use client";

import { createRoot, extend, type ReconcilerRoot, type RenderProps } from "@react-three/fiber";
import { useInsertionEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { Group, HemisphereLight, Mesh } from "three";

type CanvasProps = Pick<RenderProps<HTMLCanvasElement>, "camera" | "dpr" | "flat" | "frameloop" | "gl" | "orthographic" | "shadows">;

// Register the primitives the island uses so the default Canvas catalogue
// does not retain every geometry, texture and material in Three.js.
extend({ Group, HemisphereLight, Mesh });

export function IslandCanvas({ children, ...options }: CanvasProps & { children: ReactNode }) {
  const element = useRef<HTMLCanvasElement>(null);
  const root = useRef<ReconcilerRoot<HTMLCanvasElement> | null>(null);
  const [failure, setFailure] = useState<{ error: unknown }>();

  useInsertionEffect(() => () => {
    root.current?.unmount();
    root.current = null;
  }, []);

  useLayoutEffect(() => {
    const canvas = element.current;
    const container = canvas?.parentElement;
    if (!canvas || !container) return;
    root.current ??= createRoot(canvas);
    const current = root.current;
    let active = true;
    const resize = () => {
      const { width, height, top, left } = container.getBoundingClientRect();
      if (!width || !height) return;
      void current.configure({ ...options, size: { width, height, top, left } }).then(() => {
        if (active) current.render(children);
      }, (error: unknown) => {
        if (active) setFailure({ error });
      });
    };

    resize();
    const observer = new ResizeObserver(resize);
    observer.observe(container);
    return () => {
      active = false;
      observer.disconnect();
    };
  });

  if (failure) throw failure.error;
  return (
    <div style={{ width: "100%", height: "100%", overflow: "hidden" }} aria-hidden="true">
      <canvas ref={element} style={{ display: "block" }} />
    </div>
  );
}
