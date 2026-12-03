"use client";

import { useFrame } from "@react-three/fiber";
import { useLayoutEffect, useMemo } from "react";
import {
  Camera, DepthTexture, GLSL3, HalfFloatType, LinearFilter, Matrix4, Mesh, NearestFilter, NoBlending, NoColorSpace,
  OrthographicCamera, PlaneGeometry, Scene, ShaderMaterial, SRGBColorSpace, Vector2, Vector3,
  WebGLRenderer, WebGLRenderTarget,
} from "three";
import { goldenHour, type TimeOfDayPreset } from "../environment/timeOfDay";
import { atlasCell, useAtlas, type Atlas } from "../materials/atlas";
import { createColorLut } from "../materials/colorLut";
import { bloomBlurShader, bloomExtractShader } from "../materials/bloom.glsl";
import { postFragmentShader } from "../materials/post.glsl";
import { blitFragmentShader, blitVertexShader } from "./pixelBlit.glsl";
import { blitOrigin, bufferToWorld, selectWorldBuffer, snapCamera } from "./pixelMath";
import { qualityTiers, type QualityTier } from "./quality";

function atlasSampleUv(atlas: Atlas, swatch: string) {
  return new Vector2(...atlasCell(atlas, swatch))
    .multiplyScalar(atlas.cellSize).addScalar(0.5).divideScalar(atlas.atlasSize);
}

// Glow resolution in device pixels per glow texel, whatever the pixel size.
const glowDownsample = 6;

type PassOptions = {
  outlines: boolean;
  glow: boolean;
  grade: TimeOfDayPreset["lut"];
  preset: TimeOfDayPreset;
  labSky: boolean;
};

function createPass(atlas: Atlas, { outlines, glow, grade, preset, labSky }: PassOptions) {
  const colorOptions = {
    minFilter: NearestFilter,
    magFilter: NearestFilter,
    generateMipmaps: false,
    colorSpace: SRGBColorSpace,
  };
  const depth = outlines ? new DepthTexture(1, 1) : null;
  const target = new WebGLRenderTarget(1, 1, {
    ...colorOptions,
    depthTexture: depth,
    // The glow pass reads emissive flags from the normal-light target.
    count: outlines || glow ? 2 : 1,
  });
  const normalLight = target.textures[1];
  if (normalLight) normalLight.colorSpace = NoColorSpace;

  const postTarget = new WebGLRenderTarget(1, 1, { ...colorOptions, depthBuffer: false });
  const lut = createColorLut(grade);
  const postUniforms = {
    sceneColor: { value: target.texture },
    sceneDepth: { value: depth ?? target.texture },
    sceneNormalLight: { value: normalLight ?? target.texture },
    atlas: { value: atlas.texture },
    colorLut: { value: lut },
    outlineUv: { value: atlasSampleUv(atlas, "outline_0") },
    highlightUv: { value: atlasSampleUv(atlas, "paper_3") },
    projectionInverse: { value: new Matrix4() },
    perspective: { value: false },
    outlines: { value: outlines },
    skyUp: { value: new Vector3() },
    skySwatches: { value: labSky ? ["sky_3", "sky_2", "sky_1", "sky_0"].map((swatch) => atlasSampleUv(atlas, swatch)) : [] },
    bloomTexture: { value: target.texture },
    bloomStrength: { value: preset.glow },
    gradeSaturation: { value: preset.saturation },
    gradeWarmth: { value: preset.warmth },
    warmUv: { value: atlasSampleUv(atlas, "emissive_3") },
  };
  const bloom = glow && preset.glow > 0 ? createBloom(target) : null;
  if (bloom) postUniforms.bloomTexture.value = bloom.output;
  const graded = preset.saturation !== 1 || preset.warmth !== 0;
  const uniforms = {
    sceneColor: { value: postTarget.texture },
    origin: { value: new Vector2() },
    scaledSize: { value: new Vector2() },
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
      ...(labSky ? { LAB_SKY: 1 } : {}),
      ...(bloom ? { BLOOM: 1 } : {}),
      ...(graded ? { GRADE_ADJUST: 1 } : {}),
    },
    uniforms: postUniforms,
    fragmentShader: postFragmentShader,
  });
  const blitMaterial = new ShaderMaterial({
    ...fullscreenOptions,
    uniforms,
    fragmentShader: blitFragmentShader,
    premultipliedAlpha: true,
  });
  const quad = new Mesh(new PlaneGeometry(2, 2), blitMaterial);
  quad.frustumCulled = false;
  const scene = new Scene();
  scene.add(quad);
  const fullscreenCamera = new Camera();

  return {
    target,
    postTarget,
    uniforms,
    bloom,
    render(gl: WebGLRenderer, world: Scene, camera: Camera) {
      postUniforms.projectionInverse.value.copy(camera.projectionMatrixInverse);
      postUniforms.perspective.value = !(camera instanceof OrthographicCamera);
      gl.setRenderTarget(target);
      gl.render(world, camera);
      if (labSky) postUniforms.skyUp.value.setFromMatrixColumn(camera.matrixWorldInverse, 1);
      bloom?.render(gl, quad, scene, fullscreenCamera);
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
      lut.dispose();
      postTarget.dispose();
      target.dispose();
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

  return (camera: OrthographicCamera, width: number, height: number, ppu: number) => {
    const halfWidth = bufferToWorld(width, ppu) * camera.zoom / 2;
    const halfHeight = bufferToWorld(height, ppu) * camera.zoom / 2;
    if (camera.right !== halfWidth || camera.top !== halfHeight) {
      camera.left = -halfWidth;
      camera.right = halfWidth;
      camera.top = halfHeight;
      camera.bottom = -halfHeight;
      camera.updateProjectionMatrix();
    }

    // Keep the desired camera pose available to the rig and input.
    const { position, quaternion } = snapped;
    camera.updateWorldMatrix(true, false);
    camera.matrixWorld.decompose(position, quaternion, worldScale);
    right.set(1, 0, 0).applyQuaternion(quaternion);
    up.set(0, 1, 0).applyQuaternion(quaternion);
    const remainder = snapCamera(position.dot(right), position.dot(up), ppu);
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
  scaleOffset?: number;
  quality?: QualityTier;
  grade?: TimeOfDayPreset["lut"];
  labSky?: boolean;
  preset?: TimeOfDayPreset;
};

export function PixelPipeline({
  scaleOverride, scaleOffset, quality = "medium", grade, labSky = false, preset = goldenHour,
}: PixelPipelineProps) {
  const atlas = useAtlas();
  const tier = qualityTiers[quality];
  const { outlines, glow } = tier;
  const lut = grade ?? preset.lut;
  const pass = useMemo(
    () => createPass(atlas, { outlines, glow, grade: lut, preset, labSky }),
    [atlas, outlines, glow, lut, preset, labSky],
  );
  const snapOrthographicCamera = useMemo(() => createCameraSnap(), []);
  const deviceSize = useMemo(() => new Vector2(), []);

  useLayoutEffect(() => () => pass.dispose(), [pass]);

  useFrame(({ gl, scene, camera }) => {
    const { x: deviceWidth, y: deviceHeight } = gl.getDrawingBufferSize(deviceSize);
    if (deviceWidth < 1 || deviceHeight < 1) return;

    const { scale, width, height, pixelsPerUnit } = selectWorldBuffer(
      deviceWidth, deviceHeight, tier.targetArea, tier.pixelSize, scaleOverride, scaleOffset,
    );
    pass.target.setSize(width, height);
    pass.postTarget.setSize(width, height);
    pass.bloom?.setSize(Math.ceil(width * scale / glowDownsample), Math.ceil(height * scale / glowDownsample));

    let renderCamera = camera;
    let remainderX = 0;
    let remainderY = 0;
    if (camera instanceof OrthographicCamera) {
      const snapped = snapOrthographicCamera(camera, width, height, pixelsPerUnit);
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
      pass.render(gl, scene, renderCamera);
    } finally {
      gl.setRenderTarget(null);
      gl.info.autoReset = autoReset;
    }
  }, 1);

  return null;
}
