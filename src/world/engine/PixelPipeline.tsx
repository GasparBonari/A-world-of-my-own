"use client";

import { useFrame } from "@react-three/fiber";
import { useLayoutEffect, useMemo } from "react";
import {
  Camera, DepthTexture, GLSL3, Matrix4, Mesh, NearestFilter, NoBlending, NoColorSpace,
  OrthographicCamera, PlaneGeometry, Scene, ShaderMaterial, SRGBColorSpace, Vector2, Vector3,
  WebGLRenderer, WebGLRenderTarget,
} from "three";
import { goldenHour, type TimeOfDayPreset } from "../environment/timeOfDay";
import { atlasCell, useAtlas, type Atlas } from "../materials/atlas";
import { createColorLut } from "../materials/colorLut";
import { postFragmentShader } from "../materials/post.glsl";
import { blitFragmentShader, blitVertexShader } from "./pixelBlit.glsl";
import { blitOrigin, bufferToWorld, selectPixelBuffer, snapCamera } from "./pixelMath";
import { bufferTargetAreas, type QualityTier } from "./quality";

function atlasSampleUv(atlas: Atlas, swatch: string) {
  return new Vector2(...atlasCell(atlas, swatch))
    .multiplyScalar(atlas.cellSize).addScalar(0.5).divideScalar(atlas.atlasSize);
}

function createPass(atlas: Atlas, outlines: boolean, grade: TimeOfDayPreset["lut"]) {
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
    count: outlines ? 2 : 1,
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
  };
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
    render(gl: WebGLRenderer, world: Scene, camera: Camera) {
      postUniforms.projectionInverse.value.copy(camera.projectionMatrixInverse);
      postUniforms.perspective.value = !(camera instanceof OrthographicCamera);
      gl.setRenderTarget(target);
      gl.render(world, camera);
      gl.setRenderTarget(postTarget);
      quad.material = postMaterial;
      gl.render(scene, fullscreenCamera);
      gl.setRenderTarget(null);
      quad.material = blitMaterial;
      gl.render(scene, fullscreenCamera);
    },
    dispose() {
      quad.geometry.dispose();
      postMaterial.dispose();
      blitMaterial.dispose();
      lut.dispose();
      postTarget.dispose();
      target.dispose();
    },
  };
}

function createCameraSnap() {
  const snapped = new OrthographicCamera();
  const worldScale = new Vector3();
  const right = new Vector3();
  const up = new Vector3();

  return (camera: OrthographicCamera, width: number, height: number) => {
    const halfWidth = bufferToWorld(width) * camera.zoom / 2;
    const halfHeight = bufferToWorld(height) * camera.zoom / 2;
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
    const remainder = snapCamera(position.dot(right), position.dot(up));
    position
      .addScaledVector(right, -bufferToWorld(remainder.x))
      .addScaledVector(up, -bufferToWorld(remainder.y));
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
  quality?: QualityTier;
  grade?: TimeOfDayPreset["lut"];
};

export function PixelPipeline({ scaleOverride, quality = "medium", grade = goldenHour.lut }: PixelPipelineProps) {
  const atlas = useAtlas();
  const outlines = quality !== "low";
  const pass = useMemo(() => createPass(atlas, outlines, grade), [atlas, outlines, grade]);
  const snapOrthographicCamera = useMemo(() => createCameraSnap(), []);
  const deviceSize = useMemo(() => new Vector2(), []);

  useLayoutEffect(() => () => pass.dispose(), [pass]);

  useFrame(({ gl, scene, camera }) => {
    const { x: deviceWidth, y: deviceHeight } = gl.getDrawingBufferSize(deviceSize);
    if (deviceWidth < 1 || deviceHeight < 1) return;

    const { scale, width, height } = selectPixelBuffer(deviceWidth, deviceHeight, bufferTargetAreas[quality], scaleOverride);
    pass.target.setSize(width, height);
    pass.postTarget.setSize(width, height);

    let renderCamera = camera;
    let remainderX = 0;
    let remainderY = 0;
    if (camera instanceof OrthographicCamera) {
      const snapped = snapOrthographicCamera(camera, width, height);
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
