"use client";

import { useFrame } from "@react-three/fiber";
import { useLayoutEffect, useMemo } from "react";
import {
  Camera, DepthTexture, Mesh, NearestFilter, NoBlending, OrthographicCamera, PlaneGeometry, Scene,
  ShaderMaterial, SRGBColorSpace, Vector2, Vector3, WebGLRenderTarget,
} from "three";
import { blitFragmentShader, blitVertexShader } from "./pixelBlit.glsl";
import { blitOrigin, bufferToWorld, selectPixelBuffer, snapCamera } from "./pixelMath";
import { bufferTargetAreas } from "./quality";

function createPass() {
  const target = new WebGLRenderTarget(1, 1, {
    minFilter: NearestFilter,
    magFilter: NearestFilter,
    generateMipmaps: false,
    colorSpace: SRGBColorSpace,
    depthTexture: new DepthTexture(1, 1),
  });
  const uniforms = {
    sceneColor: { value: target.texture },
    origin: { value: new Vector2() },
    scaledSize: { value: new Vector2() },
  };
  const material = new ShaderMaterial({
    uniforms,
    vertexShader: blitVertexShader,
    fragmentShader: blitFragmentShader,
    blending: NoBlending,
    depthTest: false,
    depthWrite: false,
    premultipliedAlpha: true,
    toneMapped: false,
  });
  const quad = new Mesh(new PlaneGeometry(2, 2), material);
  quad.frustumCulled = false;
  const scene = new Scene();
  scene.add(quad);

  return {
    target,
    uniforms,
    scene,
    camera: new Camera(),
    dispose() {
      quad.geometry.dispose();
      material.dispose();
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

export function PixelPipeline({ scaleOverride }: { scaleOverride?: number }) {
  const pass = useMemo(() => createPass(), []);
  const snapOrthographicCamera = useMemo(() => createCameraSnap(), []);
  const deviceSize = useMemo(() => new Vector2(), []);

  useLayoutEffect(() => () => pass.dispose(), [pass]);

  useFrame(({ gl, scene, camera }) => {
    const { x: deviceWidth, y: deviceHeight } = gl.getDrawingBufferSize(deviceSize);
    if (deviceWidth < 1 || deviceHeight < 1) return;

    const { scale, width, height } = selectPixelBuffer(deviceWidth, deviceHeight, bufferTargetAreas.medium, scaleOverride);
    pass.target.setSize(width, height);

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
      gl.setRenderTarget(pass.target);
      gl.render(scene, renderCamera);
      gl.setRenderTarget(null);
      gl.render(pass.scene, pass.camera);
    } finally {
      gl.setRenderTarget(null);
      gl.info.autoReset = autoReset;
    }
  }, 1);

  return null;
}
