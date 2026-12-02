import { worldToBuffer } from "../engine/pixelMath";
import { normalLightOutput } from "./post.glsl";

export const worldVertexVaryings = /* glsl */ `
  varying vec2 vWorldTileUv;
  #ifdef USE_FOG
    varying float vWorldFogY;
  #endif
`;

export const worldVertexUvs = /* glsl */ `
  #include <uv_vertex>
  vWorldTileUv = uv;
`;

export const worldFogVertex = /* glsl */ `
  #include <fog_vertex>
  #ifdef USE_FOG
    // Recover world height from the projected vertex, including instance and skin transforms.
    vWorldFogY = dot(mvPosition.xyz, viewMatrix[1].xyz) + cameraPosition.y;
  #endif
`;

export const worldAtlasSampling = /* glsl */ `
  #include <map_pars_fragment>
  ${normalLightOutput}
  uniform float worldCellSize;
  uniform float worldAtlasSize;
  uniform float worldEmissiveRow;
  uniform float worldEmissiveBoost;
  uniform vec2 worldShadowCell;
  #ifdef USE_FOG
    uniform vec2 worldFogCell;
    uniform vec2 worldFogHeights;
  #endif

  vec3 worldAtlasSample(vec2 cell, vec2 tileUv) {
    vec2 texel = floor(fract(tileUv) * worldCellSize) + 0.5;
    return texture2D(map, (cell * worldCellSize + texel) / worldAtlasSize).rgb;
  }

  int bayer2(ivec2 p) {
    return ((p.x ^ p.y) & 1) * 2 + (p.y & 1);
  }

  float lightBandDither(vec2 viewPosition) {
    // Keep the pattern anchored to the snapped view plane when the camera pans.
    vec2 grid = isOrthographic
      ? (viewPosition - viewMatrix[3].xy) * ${worldToBuffer(1).toFixed(1)} + 0.25
      : gl_FragCoord.xy;
    ivec2 pixel = ivec2(floor(grid));
    int bayer = 4 * bayer2(pixel) + bayer2(pixel >> 1);
    return (float(bayer) + 0.5) / 16.0 - 0.5;
  }
`;

export const worldSurfaceFragment = /* glsl */ `
  vec2 cell = floor(vMapUv + 0.5);
  vec3 albedo = worldAtlasSample(cell, vWorldTileUv);
  // Lambert accumulated light on a white surface. Undo its 1/pi to set
  // thresholds in units of irradiance, independent of the atlas colour.
  float light = PI * dot(outgoingLight, vec3(0.2126, 0.7152, 0.0722));
  bool emissiveCell = cell.y == worldEmissiveRow;
  worldNormalLight = vec4(normal * 0.5 + 0.5, max(clamp(light, 0.0, 1.0), 0.01));
  // Flat lighting stays in one band, and hard cast-shadow jumps stay crisp.
  float lightGradient = fwidth(light);
  float bandWidth = lightGradient < 0.08 ? min(lightGradient * 2.0, 0.07) : 0.0;
  float ditheredLight = light + lightBandDither(-vViewPosition.xy) * bandWidth;
  outgoingLight = albedo;
  if (emissiveCell) {
    outgoingLight *= worldEmissiveBoost;
  } else if (ditheredLight < 0.65) {
    vec3 tint = worldAtlasSample(worldShadowCell, vec2(0.0));
    outgoingLight = ditheredLight < 0.30
      ? mix(albedo * 0.65, tint, 0.25)
      : mix(albedo * 0.82, tint, 0.10);
  }

  #ifdef USE_FOG
    #ifdef FOG_EXP2
      float haze = 1.0 - exp(-pow(fogDensity * vFogDepth, 2.0));
    #else
      float haze = smoothstep(fogNear, fogFar, vFogDepth);
    #endif
    if (worldFogHeights.x < worldFogHeights.y) {
      haze *= 1.0 - smoothstep(worldFogHeights.x, worldFogHeights.y, vWorldFogY);
    }
    float fogBand = floor(haze * 2.0 + 0.5) / 2.0;
    if (fogBand > 0.0) {
      outgoingLight = mix(outgoingLight, worldAtlasSample(worldFogCell, vec2(0.0)), fogBand);
    }
  #endif
  #include <opaque_fragment>
`;
