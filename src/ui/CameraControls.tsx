"use client";

import { useWorldStore } from "../state/worldStore";

export function CameraControls() {
  const rotate = useWorldStore((state) => state.rotate);
  const setZoom = useWorldStore((state) => state.setZoom);
  const zoom = useWorldStore((state) => state.zoom);
  const zoomAvailable = useWorldStore((state) => state.zoomAvailable);

  return (
    <>
      <button type="button" aria-keyshortcuts="Q" onClick={() => rotate(-1)}>
        Rotate left<kbd aria-hidden="true"> (Q)</kbd>
      </button>
      <button type="button" aria-keyshortcuts="E" onClick={() => rotate(1)}>
        Rotate right<kbd aria-hidden="true"> (E)</kbd>
      </button>
      {zoomAvailable && (
        <button type="button" onClick={() => setZoom(zoom === 0 ? -1 : 0)}>
          {zoom === 0 ? "Zoom out" : "Zoom in"}<kbd aria-hidden="true">{zoom === 0 ? " (−)" : " (+)"}</kbd>
        </button>
      )}
    </>
  );
}
