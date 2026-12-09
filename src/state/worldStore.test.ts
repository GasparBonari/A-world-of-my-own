import { afterEach, expect, it } from "vitest";
import { useSettingsStore } from "./settingsStore";
import { useWorldStore } from "./worldStore";

afterEach(() => {
  useWorldStore.setState(useWorldStore.getInitialState(), true);
  useSettingsStore.setState(useSettingsStore.getInitialState(), true);
});

it("keeps Explore and the current orbit controls through the doorway", () => {
  const { setCameraMode, setInterior } = useWorldStore.getState();
  const preference = useSettingsStore.getState().preferredCamera;
  setCameraMode("explore");
  useWorldStore.setState({ exploreFar: true, orbitButton: 1 });
  setInterior(true);
  expect(useWorldStore.getState()).toMatchObject({ interior: true, cameraMode: "explore", exploreFar: true, orbitButton: 1 });
  expect(useSettingsStore.getState().preferredCamera).toBe(preference);
  setInterior(false);
  expect(useWorldStore.getState()).toMatchObject({ interior: false, cameraMode: "explore", exploreFar: true });
});

it("remembers a camera mode chosen inside the cabin", () => {
  const { setInterior, toggleCameraMode } = useWorldStore.getState();
  setInterior(true);
  toggleCameraMode();
  expect(useWorldStore.getState().cameraMode).toBe("explore");
  setInterior(false);
  expect(useWorldStore.getState().cameraMode).toBe("explore");
  expect(useSettingsStore.getState().preferredCamera).toBe("explore");
});

it("keeps the exterior diorama view and zoom through a doorway crossing", () => {
  useWorldStore.setState({ view: 3, zoom: -1, zoomAvailable: true });
  const { setInterior, setZoom } = useWorldStore.getState();
  setInterior(true);
  setZoom(0);
  setInterior(false);
  expect(useWorldStore.getState()).toMatchObject({ cameraMode: "diorama", view: 3, zoom: -1 });
});

it("accepts menu travel requests only after landing in a ready world", () => {
  const { land, travelTo } = useWorldStore.getState();
  useWorldStore.setState({ status: "loading" });
  travelTo("skills");
  expect(useWorldStore.getState().travelTarget).toBeNull();
  useWorldStore.setState({ status: "ready" });
  travelTo("skills");
  expect(useWorldStore.getState().travelTarget).toBeNull();
  land();
  travelTo("contact");
  expect(useWorldStore.getState().travelTarget).toBe("contact");
});

it.each(["diorama", "explore"] as const)("starts on the overview and lands in the saved %s camera", (preferredCamera) => {
  useSettingsStore.getState().setPreferredCamera(preferredCamera);
  const { land, resetArrival } = useWorldStore.getState();
  expect(land()).toBe(false);
  useWorldStore.setState({ status: "ready" });
  expect(useWorldStore.getState()).toMatchObject({ arrival: "overview", view: 0, zoom: 0, cameraMode: "diorama" });
  expect(land()).toBe(true);
  expect(land()).toBe(false);
  expect(useWorldStore.getState()).toMatchObject({ arrival: "landed", cameraMode: preferredCamera });

  useWorldStore.setState({ view: 2, zoom: -1, overviewInset: { left: 200, bottom: 30 } });
  resetArrival();
  expect(useWorldStore.getState()).toMatchObject({
    arrival: "overview", view: 0, zoom: 0, cameraMode: "diorama", overviewInset: { left: 0, bottom: 0 },
  });
  expect(useSettingsStore.getState().preferredCamera).toBe(preferredCamera);
});
