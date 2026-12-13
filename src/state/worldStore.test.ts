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
  const { startArrival, land, travelTo } = useWorldStore.getState();
  useWorldStore.setState({ status: "loading" });
  travelTo("skills");
  expect(useWorldStore.getState().travelTarget).toBeNull();
  useWorldStore.setState({ status: "ready" });
  travelTo("skills");
  expect(useWorldStore.getState().travelTarget).toBeNull();
  startArrival(false);
  travelTo("skills");
  expect(useWorldStore.getState().travelTarget).toBeNull();
  land(true);
  travelTo("contact");
  expect(useWorldStore.getState().travelTarget).toBe("contact");
});

it.each(["diorama", "explore"] as const)("starts on the overview and lands in the saved %s camera", (preferredCamera) => {
  useSettingsStore.getState().setPreferredCamera(preferredCamera);
  const { startArrival, land, resetArrival } = useWorldStore.getState();
  expect(startArrival(false)).toBe(false);
  useWorldStore.setState({ status: "ready" });
  expect(useWorldStore.getState()).toMatchObject({ arrival: "overview", view: 0, zoom: 0, cameraMode: "diorama" });
  expect(startArrival(false)).toBe(true);
  expect(startArrival(false)).toBe(false);
  expect(useWorldStore.getState()).toMatchObject({ arrival: "flight", cameraMode: "diorama" });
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

it("preserves the overview inset in flight and clears it on a skipped landing", () => {
  const overviewInset = { left: 400, bottom: 0 };
  useWorldStore.setState({ status: "ready", overviewInset });
  const { land, startArrival } = useWorldStore.getState();
  expect(land(true)).toBe(false);
  startArrival(false);
  expect(useWorldStore.getState().overviewInset).toBe(overviewInset);
  expect(land(true)).toBe(true);
  expect(useWorldStore.getState()).toMatchObject({
    arrival: "landed", arrivalSkipped: true, overviewInset: { left: 0, bottom: 0 },
  });
  expect(land(true)).toBe(false);
});

it("cuts directly to the saved camera with reduced motion", () => {
  useSettingsStore.getState().setPreferredCamera("explore");
  useWorldStore.setState({ status: "ready" });
  expect(useWorldStore.getState().startArrival(true)).toBe(true);
  expect(useWorldStore.getState()).toMatchObject({ arrival: "landed", arrivalSkipped: false, cameraMode: "explore" });
});

it("starts from a chosen landmark, or the beach, and forgets it on reset", () => {
  useWorldStore.setState({ status: "ready" });
  const { startArrival, resetArrival, land } = useWorldStore.getState();
  expect(startArrival(false, "lighthouse")).toBe(true);
  expect(useWorldStore.getState()).toMatchObject({ arrival: "flight", startAt: { id: "lighthouse" } });
  // A second choice mid-flight doesn't move the player again.
  expect(startArrival(false, "cabin")).toBe(false);
  expect(useWorldStore.getState().startAt?.id).toBe("lighthouse");
  land();
  resetArrival();
  expect(useWorldStore.getState().startAt).toBeNull();

  expect(startArrival(true, "campsite")).toBe(true);
  expect(useWorldStore.getState()).toMatchObject({ arrival: "landed", startAt: { id: "campsite" } });
  resetArrival();
  expect(startArrival(false)).toBe(true);
  expect(useWorldStore.getState().startAt).toBeNull();
});

it("hands the canvas to a game only once landed, keeps the player put mid-game, and resets with the arrival", () => {
  const world = () => useWorldStore.getState();
  world().startGame("snowboard");
  expect(world().game).toBeNull();
  useWorldStore.setState({ status: "ready", arrival: "landed", travelTarget: "about" });
  world().startGame("snowboard");
  expect(world()).toMatchObject({ game: "snowboard", travelTarget: null });
  world().startGame("surf");
  expect(world().game).toBe("snowboard");
  world().travelTo("projects");
  expect(world().travelTarget).toBeNull();
  world().endGame();
  world().travelTo("projects");
  expect(world()).toMatchObject({ game: null, travelTarget: "projects" });
  world().startGame("snowboard");
  world().resetArrival();
  expect(world().game).toBeNull();
});

it("holds the current spawn and camera on the map, including while browsing panels", () => {
  const world = () => useWorldStore.getState();
  expect(world().toggleMap(true)).toBe(false);
  useWorldStore.setState({
    status: "ready", arrival: "landed", cameraMode: "explore", exploreFar: true, view: 3, interior: true,
  });
  world().startGame("snowboard");
  expect(world().toggleMap(true)).toBe(false);
  world().endGame();

  expect(world().toggleMap(true)).toBe(true);
  world().travelTo("about");
  world().startGame("snowboard");
  expect(world()).toMatchObject({ map: "open", travelTarget: null, game: null, startAt: null });
  expect(world().toggleMap(true)).toBe(true);
  expect(world()).toMatchObject({ map: null, arrival: "landed", cameraMode: "explore", exploreFar: true, view: 3, interior: true });
});

it("reverses an ascent and allows a second trip to the same landmark", () => {
  const world = () => useWorldStore.getState();
  useWorldStore.setState({ status: "ready", arrival: "landed" });
  world().toggleMap(false);
  expect(world().map).toBe("up");
  world().chooseMapPin("lift", false);
  expect(world().startAt).toBeNull();
  world().toggleMap(false);
  expect(world().map).toBe("down");
  useWorldStore.setState({ map: "open" });
  world().chooseMapPin("lift", false);
  expect(world()).toMatchObject({ map: "down", startAt: { id: "lift" } });
  const spawn = world().startAt;
  useWorldStore.setState({ map: "open" });
  world().chooseMapPin("lift", true);
  expect(world().map).toBeNull();
  expect(world().startAt).toEqual(spawn);
  expect(world().startAt).not.toBe(spawn);
});

it("surfs in place under the Explore camera, then restores the visitor's camera and cuts back to the boards", () => {
  const world = () => useWorldStore.getState();
  useWorldStore.setState({ status: "ready", arrival: "landed", cameraMode: "diorama", orbitButton: 1 });
  useSettingsStore.getState().setPreferredCamera("diorama");
  world().startGame("surf");
  expect(world()).toMatchObject({ game: "surf", cameraMode: "explore", gameCamera: "diorama", orbitButton: 0 });
  expect(useSettingsStore.getState().preferredCamera).toBe("diorama");
  expect(world().toggleMap(true)).toBe(false);
  const rack = { x: 7, z: 107, facing: 1 };
  const returnTo = { id: "beach", at: rack } as const;
  world().endGame(returnTo);
  expect(world()).toMatchObject({ game: null, cameraMode: "diorama", gameCamera: null, startAt: returnTo });
  const first = world().startAt;

  world().startGame("snowboard");
  expect(world()).toMatchObject({ game: "snowboard", cameraMode: "diorama", gameCamera: null });
  world().endGame();
  expect(world().startAt).toBe(first);

  world().startGame("surf");
  world().endGame(returnTo);
  expect(world().startAt).not.toBe(first);
});
