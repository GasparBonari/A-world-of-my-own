"use client";

import { useWorldStore } from "../state/worldStore";

function OrbitButton({ step, label, shortcut }: { step: -1 | 1; label: string; shortcut: string }) {
  function release() {
    if (useWorldStore.getState().orbitButton === step) useWorldStore.setState({ orbitButton: 0 });
  }

  return (
    <button
      type="button"
      aria-keyshortcuts={shortcut}
      onPointerDown={(event) => {
        if (event.button !== 0 || !event.isPrimary) return;
        event.currentTarget.setPointerCapture(event.pointerId);
        useWorldStore.setState((state) => ({ orbitButton: step, orbitStep: state.orbitStep + step }));
      }}
      onLostPointerCapture={release}
      onClick={(event) => {
        if (event.detail === 0) useWorldStore.setState((state) => ({ orbitStep: state.orbitStep + step }));
      }}
    >
      {label}<kbd aria-hidden="true"> ({shortcut})</kbd>
    </button>
  );
}

export function CameraControls() {
  const rotate = useWorldStore((state) => state.rotate);
  const setZoom = useWorldStore((state) => state.setZoom);
  const zoom = useWorldStore((state) => state.zoom);
  const zoomAvailable = useWorldStore((state) => state.zoomAvailable);
  const explore = useWorldStore((state) => state.cameraMode === "explore");
  const exploreFar = useWorldStore((state) => state.exploreFar);
  const inside = useWorldStore((state) => state.interior !== null);
  const toggleCameraMode = useWorldStore((state) => state.toggleCameraMode);
  const zoomedOut = explore ? exploreFar : zoom === -1;

  return (
    <>
      {explore ? (
        <>
          <OrbitButton step={-1} label="Orbit left" shortcut="Q" />
          <OrbitButton step={1} label="Orbit right" shortcut="E" />
        </>
      ) : (
        <>
          <button type="button" aria-keyshortcuts="Q" onClick={() => rotate(-1)}>
            Rotate left<kbd aria-hidden="true"> (Q)</kbd>
          </button>
          <button type="button" aria-keyshortcuts="E" onClick={() => rotate(1)}>
            Rotate right<kbd aria-hidden="true"> (E)</kbd>
          </button>
        </>
      )}
      {!inside && (explore || zoomAvailable) && (
        <button type="button" onClick={() => setZoom(zoomedOut ? 0 : -1)}>
          {zoomedOut ? "Zoom in" : "Zoom out"}<kbd aria-hidden="true">{zoomedOut ? " (+)" : " (−)"}</kbd>
        </button>
      )}
      {!inside && (
        <button type="button" aria-keyshortcuts="V" onClick={toggleCameraMode}>
          {explore ? "Diorama camera" : "Explore camera"}<kbd aria-hidden="true"> (V)</kbd>
        </button>
      )}
    </>
  );
}
