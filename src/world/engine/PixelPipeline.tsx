"use client";

import { useFrame, useThree } from "@react-three/fiber";
import { useLayoutEffect, useMemo, useRef } from "react";
import {
  Camera, DepthTexture, GLSL3, HalfFloatType, LinearFilter, Matrix4, Mesh, MeshDepthMaterial, NearestFilter, NoBlending, NoColorSpace,
  OrthographicCamera, PerspectiveCamera, PlaneGeometry, RedFormat, Scene, ShaderMaterial, SRGBColorSpace, Vector2, Vector3, Vector4,
  WebGLRenderer, WebGLRenderTarget,
} from "three";
import { useWorldStore } from "../../state/worldStore";
import { lampSlots, nearestLamps, pointLights, registeredLamps, type LampSource } from "../environment/nightLights";
import { goldenHour, type TimeOfDayPreset } from "../environment/timeOfDay";
import { registeredWeather } from "../environment/weather";
import { atlasSampleUv, useAtlas, type Atlas } from "../materials/atlas";
import { createColorLut } from "../materials/colorLut";
import { bloomBlurShader, bloomExtractShader } from "../materials/bloom.glsl";
import { lampDefines, postFragmentShader } from "../materials/post.glsl";
import { blitFragmentShader, blitVertexShader } from "./pixelBlit.glsl";
import { blitOrigin, bufferToWorld, canZoomOut, selectWorldBuffer, snapCamera } from "./pixelMath";
import { qualityTiers, type QualityTier } from "./quality";
import { activeStage } from "./stage";

// Glow resolution in device pixels per glow texel, whatever the pixel size.
const glowDownsample = 6;
const viewDissolve = { duration: 0.2, steps: 0 };
// A new time of day dissolves in eight dithered steps (10.2).
const presetDissolve = { duration: 1.2, steps: 8 };

type PassOptions = {
  glow: boolean;
  labSky: boolean;
  cameraDissolve: boolean;
};

function createPass(atlas: Atlas, { glow, labSky, cameraDissolve }: PassOptions) {
  const pixelTexture = {
    minFilter: NearestFilter,
    magFilter: NearestFilter,
    generateMipmaps: false,
  };
  const colorOptions = { ...pixelTexture, colorSpace: SRGBColorSpace };
  const depth = new DepthTexture(1, 1);
  const target = new WebGLRenderTarget(1, 1, {
    ...colorOptions,
    depthTexture: depth,
    count: 2,
  });
  const normalLight = target.textures[1];
  normalLight.colorSpace = NoColorSpace;
  const playerDepth = cameraDissolve ? new DepthTexture(1, 1) : null;
  const playerTarget = playerDepth && new WebGLRenderTarget(1, 1, {
    ...pixelTexture, format: RedFormat, depthTexture: playerDepth,
  });
  const depthMaterial = playerTarget && new MeshDepthMaterial({ colorWrite: false });

  const postOptions = { ...colorOptions, depthBuffer: false };
  let postTarget = new WebGLRenderTarget(1, 1, postOptions);
  let spareTarget: WebGLRenderTarget | undefined;
  let lastView = "";
  let lastWidth = 0;
  let lastHeight = 0;
  let dissolveStart = -Infinity;
  let dissolve = viewDissolve;
  let shownPreset: TimeOfDayPreset | undefined;
  let shownLut: TimeOfDayPreset["lut"] | undefined;
  const luts = new Map<TimeOfDayPreset["lut"], ReturnType<typeof createColorLut>>();
  const postUniforms = {
    sceneColor: { value: target.texture },
    sceneDepth: { value: depth },
    playerDepth: { value: playerDepth },
    sceneNormalLight: { value: normalLight },
    atlas: { value: atlas.texture },
    overview: { value: false },
    deepWaterUv: { value: atlasSampleUv(atlas, "water_0") },
    colorLut: { value: null as ReturnType<typeof createColorLut> | null },
    outlineUv: { value: atlasSampleUv(atlas, "outline_0") },
    highlightUv: { value: atlasSampleUv(atlas, "paper_3") },
    projectionInverse: { value: new Matrix4() },
    bloomTexture: { value: target.texture },
    // The time of day sets the grade (setPreset). Both adjustments stay compiled in, so a change never recompiles.
    bloomStrength: { value: 0 },
    gradeSaturation: { value: 1 },
    gradeTintAmount: { value: 0 },
    gradeTintUv: { value: new Vector2() },
    darken: { value: new Vector3(0, 1, 1) },
    darkenUv: { value: new Vector2() },
    lampStrength: { value: 0 },
    lampCount: { value: 0 },
    lamps: { value: Array.from({ length: lampSlots }, () => new Vector4()) },
    lampUv: { value: atlasSampleUv(atlas, "emissive_1") },
    viewToWorld: { value: new Matrix4() },
    overcast: { value: 0 },
    overcastUv: { value: atlasSampleUv(atlas, "metal_3") },
  };
  let lampSources: readonly LampSource[] = [];
  const lampFocus = new Vector3(Infinity, 0, 0);
  const lampTarget = new Vector3();
  const skyUniforms = process.env.NODE_ENV === "development" && labSky ? {
    skyEnabled: { value: false },
    skyUp: { value: new Vector3() },
    skySwatches: { value: [new Vector2(), new Vector2(), new Vector2(), new Vector2()] },
  } : undefined;
  const bloom = glow ? createBloom(target) : null;
  if (bloom) postUniforms.bloomTexture.value = bloom.output;
  const uniforms = {
    sceneColor: { value: postTarget.texture },
    origin: { value: new Vector2() },
    scaledSize: { value: new Vector2() },
    pixelScale: { value: 1 },
    previousColor: { value: postTarget.texture },
    previousOrigin: { value: new Vector2() },
    previousScaledSize: { value: new Vector2() },
    dissolve: { value: 1 },
  };
  const fullscreenOptions = {
    vertexShader: blitVertexShader,
    blending: NoBlending,
    depthTest: false,
    depthWrite: false,
    toneMapped: false,
  };
  const postMaterial = new ShaderMaterial({
    ...fullscreenOptions,
    glslVersion: GLSL3,
    defines: {
      ...(skyUniforms ? { LAB_SKY: 1 } : {}),
      ...(bloom ? { BLOOM: 1 } : {}),
      GRADE_ADJUST: 1,
      DARKEN: 1,
      ...lampDefines(lampSlots, pointLights),
      ...(playerDepth ? { PLAYER_SILHOUETTE: 1 } : {}),
    },
    uniforms: { ...postUniforms, ...skyUniforms },
    fragmentShader: postFragmentShader,
  });
  const blitMaterial = new ShaderMaterial({
    ...fullscreenOptions,
    defines: cameraDissolve ? { CAMERA_DISSOLVE: 1 } : {},
    uniforms,
    fragmentShader: blitFragmentShader,
    premultipliedAlpha: true,
  });
  const quad = new Mesh(new PlaneGeometry(2, 2), blitMaterial);
  quad.frustumCulled = false;
  const scene = new Scene();
  scene.add(quad);
  const fullscreenCamera = new Camera();

  function startDissolve(time: number, kind: typeof viewDissolve) {
    // Retain the graded frame and its exact pixel placement without drawing the world twice.
    const previous = postTarget;
    postTarget = spareTarget ?? new WebGLRenderTarget(1, 1, postOptions);
    spareTarget = previous;
    uniforms.sceneColor.value = postTarget.texture;
    uniforms.previousColor.value = previous.texture;
    uniforms.previousOrigin.value.copy(uniforms.origin.value);
    uniforms.previousScaledSize.value.copy(uniforms.scaledSize.value);
    dissolveStart = time;
    dissolve = kind;
  }

  return {
    target,
    uniforms,
    bloom,
    updateView(view: string, width: number, height: number, time: number, animate: boolean) {
      if (!animate || lastWidth !== width || lastHeight !== height) {
        dissolveStart = -Infinity;
        lastWidth = width;
        lastHeight = height;
      } else if (view !== lastView) {
        startDissolve(time, viewDissolve);
      }
      lastView = view;
    },
    /** Grades with a time of day. A change dissolves from the last frame when `animate`, else it cuts. */
    setPreset(preset: TimeOfDayPreset, lut: TimeOfDayPreset["lut"], time: number, animate: boolean) {
      if (preset === shownPreset && lut === shownLut) return;
      // A view change in the same frame already holds the previous frame.
      if (shownPreset && animate && cameraDissolve && dissolveStart !== time && lastWidth > 0) {
        startDissolve(time, presetDissolve);
      }
      shownPreset = preset;
      shownLut = lut;
      let texture = luts.get(lut);
      if (!texture) luts.set(lut, texture = createColorLut(lut));
      postUniforms.colorLut.value = texture;
      postUniforms.bloomStrength.value = preset.glow;
      postUniforms.gradeSaturation.value = preset.saturation;
      postUniforms.gradeTintAmount.value = preset.tintAmount;
      postUniforms.gradeTintUv.value = atlasSampleUv(atlas, preset.tint);
      const { darken } = preset;
      postUniforms.darken.value.set(darken?.hue ?? 0, darken?.exposure ?? 1, darken?.saturation ?? 1);
      postUniforms.darkenUv.value = atlasSampleUv(atlas, darken?.swatch ?? "foam_3");
      postUniforms.lampStrength.value = preset.lamps;
      if (skyUniforms) skyUniforms.skySwatches.value = preset.sky.bands.map((swatch) => atlasSampleUv(atlas, swatch));
    },
    /** The lamps nearest the island's focus, refreshed as the focus moves a metre or the sources change. */
    updateLamps(active: boolean) {
      const { sources, focus } = registeredLamps();
      if (!active || !focus) {
        postUniforms.lampCount.value = 0;
        lampSources = [];
        return;
      }
      if (sources === lampSources && lampFocus.distanceTo(lampTarget.set(focus.x, focus.y, focus.z)) < 1) return;
      lampSources = sources;
      lampFocus.set(focus.x, focus.y, focus.z);
      const nearest = nearestLamps(sources, focus.x, focus.y, focus.z);
      nearest.forEach(({ x, y, z, reach }, index) => postUniforms.lamps.value[index].set(x, y, z, reach));
      postUniforms.lampCount.value = nearest.length;
    },
    /** How grey the island's weather is, 0–1. */
    setOvercast(amount: number) {
      postUniforms.overcast.value = amount;
    },
    /** Advances the dissolve, returning true while it runs. */
    updateDissolve(time: number) {
      const progress = Math.max(0, Math.min(1, (time - dissolveStart) / dissolve.duration));
      uniforms.dissolve.value = dissolve.steps && progress < 1
        ? Math.floor(progress * dissolve.steps) / dissolve.steps : progress;
      return uniforms.dissolve.value < 1;
    },
    render(gl: WebGLRenderer, world: Scene, camera: Camera, pixelScale: number, overview: boolean) {
      uniforms.pixelScale.value = pixelScale;
      postUniforms.overview.value = overview;
      postUniforms.projectionInverse.value.copy(camera.projectionMatrixInverse);
      gl.setRenderTarget(target);
      gl.render(world, camera);
      // Rendering brought the camera's world matrix up to date.
      postUniforms.viewToWorld.value.copy(camera.matrixWorld);
      if (playerTarget && depthMaterial) {
        const player = world.getObjectByName("player")?.getObjectByName("character");
        playerTarget.setSize(target.width, target.height);
        gl.setRenderTarget(playerTarget);
        if (player instanceof Mesh) {
          // Use the nearest posed surface so overlapping limbs never occlude themselves.
          const material = player.material;
          player.material = depthMaterial;
          try {
            gl.render(player, camera);
          } finally {
            player.material = material;
          }
        } else {
          gl.clearDepth();
        }
      }
      if (skyUniforms) {
        skyUniforms.skyEnabled.value = camera instanceof PerspectiveCamera;
        if (skyUniforms.skyEnabled.value) skyUniforms.skyUp.value.setFromMatrixColumn(camera.matrixWorldInverse, 1);
      }
      bloom?.render(gl, quad, scene, fullscreenCamera);
      postTarget.setSize(target.width, target.height);
      gl.setRenderTarget(postTarget);
      quad.material = postMaterial;
      gl.render(scene, fullscreenCamera);
      gl.setRenderTarget(null);
      quad.material = blitMaterial;
      gl.render(scene, fullscreenCamera);
    },
    dispose() {
      bloom?.dispose();
      quad.geometry.dispose();
      postMaterial.dispose();
      blitMaterial.dispose();
      luts.forEach((texture) => texture.dispose());
      spareTarget?.dispose();
      postTarget.dispose();
      target.dispose();
      playerTarget?.dispose();
      depthMaterial?.dispose();
    },
  };
}

function createBloom(source: WebGLRenderTarget) {
  const options = { minFilter: LinearFilter, magFilter: LinearFilter, generateMipmaps: false, depthBuffer: false, type: HalfFloatType };
  const targets = [new WebGLRenderTarget(1, 1, options), new WebGLRenderTarget(1, 1, options)] as const;
  const size = new Vector2(1, 1);
  const fullscreen = { vertexShader: blitVertexShader, blending: NoBlending, depthTest: false, depthWrite: false, toneMapped: false };
  const extract = new ShaderMaterial({
    ...fullscreen,
    fragmentShader: bloomExtractShader,
    uniforms: {
      sceneColor: { value: source.textures[0] },
      sceneNormalLight: { value: source.textures[1] },
      sourceSize: { value: new Vector2() },
      targetSize: { value: size },
    },
  });
  const blur = new ShaderMaterial({
    ...fullscreen,
    fragmentShader: bloomBlurShader,
    uniforms: { source: { value: targets[0].texture }, direction: { value: new Vector2() }, targetSize: { value: size } },
  });

  return {
    output: targets[0].texture,
    setSize(width: number, height: number) {
      size.set(width, height);
      targets.forEach((target) => target.setSize(width, height));
    },
    render(gl: WebGLRenderer, quad: Mesh, scene: Scene, camera: Camera) {
      extract.uniforms.sourceSize.value.set(source.width, source.height);
      quad.material = extract;
      gl.setRenderTarget(targets[0]);
      gl.render(scene, camera);
      quad.material = blur;
      // Two separable passes, the second spread wider, for a soft falloff.
      for (const [x, y] of [[1, 0], [0, 1], [2, 0], [0, 2]]) {
        const [from, to] = x ? targets : [targets[1], targets[0]];
        blur.uniforms.source.value = from.texture;
        blur.uniforms.direction.value.set(x, y);
        gl.setRenderTarget(to);
        gl.render(scene, camera);
      }
    },
    dispose() {
      extract.dispose();
      blur.dispose();
      targets.forEach((target) => target.dispose());
    },
  };
}

function createCameraSnap() {
  const snapped = new OrthographicCamera();
  const worldScale = new Vector3();
  const right = new Vector3();
  const up = new Vector3();

  return (camera: OrthographicCamera, width: number, height: number, ppu: number, rotating: boolean) => {
    // Keep the desired camera pose available to the rig and input.
    const { position, quaternion } = snapped;
    camera.updateWorldMatrix(true, false);
    camera.matrixWorld.decompose(position, quaternion, worldScale);
    right.set(1, 0, 0).applyQuaternion(quaternion);
    up.set(0, 1, 0).applyQuaternion(quaternion);

    const framing: unknown = camera.userData.dioramaFraming;
    const centreX = framing instanceof Vector3 ? framing.dot(right) : 0;
    const centreY = framing instanceof Vector3 ? framing.dot(up) : 0;
    const halfWidth = bufferToWorld(width, ppu) * camera.zoom / 2;
    const halfHeight = bufferToWorld(height, ppu) * camera.zoom / 2;
    const left = centreX - halfWidth;
    const rightEdge = centreX + halfWidth;
    const top = centreY + halfHeight;
    const bottom = centreY - halfHeight;
    if (camera.left !== left || camera.right !== rightEdge || camera.top !== top || camera.bottom !== bottom) {
      camera.left = left;
      camera.right = rightEdge;
      camera.top = top;
      camera.bottom = bottom;
      camera.updateProjectionMatrix();
    }

    if (rotating) return { camera, remainder: { x: 0, y: 0 } };

    // Snap the projected centre, which includes the orthographic lens shift.
    const remainder = snapCamera(position.dot(right) + centreX, position.dot(up) + centreY, ppu);
    position
      .addScaledVector(right, -bufferToWorld(remainder.x, ppu))
      .addScaledVector(up, -bufferToWorld(remainder.y, ppu));
    snapped.projectionMatrix.copy(camera.projectionMatrix);
    snapped.projectionMatrixInverse.copy(camera.projectionMatrixInverse);
    snapped.near = camera.near;
    snapped.far = camera.far;
    snapped.layers.mask = camera.layers.mask;

    return { camera: snapped, remainder };
  };
}

type PixelPipelineProps = {
  scaleOverride?: number;
  cameraReducedMotion?: () => boolean;
  quality?: QualityTier;
  grade?: TimeOfDayPreset["lut"];
  labSky?: boolean;
  interiorFitWidth?: number;
  preset?: TimeOfDayPreset;
};

export function PixelPipeline({
  scaleOverride, cameraReducedMotion, quality = "medium", grade, labSky = false,
  interiorFitWidth, preset = goldenHour,
}: PixelPipelineProps) {
  const atlas = useAtlas();
  const tier = qualityTiers[quality];
  const { glow } = tier;
  const development = process.env.NODE_ENV === "development";
  const labScale = development ? scaleOverride : undefined;
  const labBackdrop = development && labSky;
  const cameraDissolve = cameraReducedMotion !== undefined;
  const pass = useMemo(
    () => createPass(atlas, { glow, labSky: labBackdrop, cameraDissolve }),
    [atlas, glow, labBackdrop, cameraDissolve],
  );
  const snapOrthographicCamera = useMemo(() => createCameraSnap(), []);
  const deviceSize = useMemo(() => new Vector2(), []);
  const invalidate = useThree((state) => state.invalidate);
  const wasSurfing = useRef(false);

  useLayoutEffect(() => () => pass.dispose(), [pass]);
  // The scene retints in place, so a still frame must be asked for.
  useLayoutEffect(() => invalidate(), [invalidate, preset]);
  useLayoutEffect(() => {
    function redraw() {
      if (!document.hidden) invalidate();
    }
    document.addEventListener("visibilitychange", redraw);
    return () => document.removeEventListener("visibilitychange", redraw);
  }, [invalidate]);

  useFrame((state) => {
    const { gl, frameloop } = state;
    if (document.hidden || gl.getContext().isContextLost()) return;
    // A game replaces the island's scene and camera in the same buffers (8.3).
    const stage = activeStage();
    const { scene, camera } = stage ?? state;
    const { x: deviceWidth, y: deviceHeight } = gl.getDrawingBufferSize(deviceSize);
    if (deviceWidth < 1 || deviceHeight < 1) return;

    let scaleOffset = 0;
    const world = useWorldStore.getState();
    const backToBeach = wasSurfing.current && !world.game;
    wasSurfing.current = world.game === "surf";
    const mapFlight = world.map === "up" || world.map === "down";
    const flying = world.arrival === "flight" || mapFlight;
    const projection: unknown = camera.userData.pixelsPerUnit;
    const overview = typeof projection === "number";
    const interior = !stage && (!overview || (mapFlight && world.cameraMode === "diorama")) &&
      camera instanceof OrthographicCamera && world.interior;
    const time = performance.now() / 1000;
    if (cameraReducedMotion) {
      const explore = camera instanceof PerspectiveCamera;
      const available = canZoomOut(deviceWidth, deviceHeight, tier.targetArea, tier.pixelSize, labScale);
      if (available !== world.zoomAvailable) useWorldStore.setState({ zoomAvailable: available });
      const zoomedOut = !explore && (!world.map || world.cameraMode === "diorama") && available && world.zoom === -1;
      const playView = explore ? "explore" : interior ? "interior" : zoomedOut ? "wide" : "close";
      pass.updateView(
        // The whole flight is one view, so skipping either leg dissolves into the landed camera.
        stage ? "game" : world.arrival === "overview" || world.map === "open" ? "overview" : flying ? "flight" : playView,
        deviceWidth, deviceHeight, time,
        world.status === "ready" && !flying && !backToBeach && !cameraReducedMotion(),
      );
      scaleOffset = zoomedOut || (overview && !flying) ? 0 : 1;
    }
    // A game on its own stage keeps golden hour, like its own sky and sun.
    const graded = stage ? goldenHour : preset;
    pass.setPreset(graded, (development ? grade : undefined) ?? graded.lut, time,
      world.status === "ready" && !flying && cameraReducedMotion?.() === false);
    pass.updateLamps(!stage && graded.lamps > 0);
    // Games keep fair weather too.
    pass.setOvercast(stage ? 0 : registeredWeather()?.overcast ?? 0);
    if (pass.updateDissolve(time) && frameloop === "demand") invalidate();

    const { scale, width, height, pixelsPerUnit } = selectWorldBuffer(
      deviceWidth, deviceHeight, tier.targetArea, tier.pixelSize, labScale,
      scaleOffset, interior ? { scaleBoost: 1, fitWidth: interiorFitWidth } : undefined,
    );
    pass.target.setSize(width, height);
    pass.bloom?.setSize(Math.ceil(width * scale / glowDownsample), Math.ceil(height * scale / glowDownsample));

    let renderCamera = camera;
    let remainderX = 0;
    let remainderY = 0;
    if (camera instanceof OrthographicCamera) {
      const ppu = overview ? projection : pixelsPerUnit;
      const unsnapped = camera.userData.unsnapped === true || (cameraDissolve && world.rotating);
      const snapped = snapOrthographicCamera(camera, width, height, ppu, unsnapped);
      renderCamera = snapped.camera;
      remainderX = snapped.remainder.x;
      remainderY = snapped.remainder.y;
    } else if (camera.aspect !== width / height) {
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
    }

    pass.uniforms.origin.value.set(
      blitOrigin(deviceWidth, width, scale, remainderX),
      blitOrigin(deviceHeight, height, scale, remainderY),
    );
    pass.uniforms.scaledSize.value.set(width * scale, height * scale);

    const { autoReset } = gl.info;
    gl.info.autoReset = false;
    gl.info.reset();
    try {
      pass.render(gl, scene, renderCamera, scale, overview);
    } finally {
      gl.setRenderTarget(null);
      gl.info.autoReset = autoReset;
    }
    if (world.arrivalSkipped) {
      useWorldStore.setState({ arrivalSkipped: false });
      if (world.travelTarget) invalidate();
    }
  }, 1);

  return null;
}
