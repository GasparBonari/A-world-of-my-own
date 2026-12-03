import { normalLightOutput } from "./post.glsl";

export const worldVertexVaryings = /* glsl */ `
  varying vec2 vWorldTileUv;
  #ifdef USE_FOG
    varying float vWorldFogY;
    varying float vWorldFade;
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
    vWorldFade = worldFade;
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
  uniform vec2 worldWarmCell;
  #ifdef USE_FOG
    uniform vec2 worldFogCell;
    uniform vec2 worldDeepWaterCell;
    uniform vec2 worldFogHeights;
    uniform sampler2D worldTileAverages;

    float bayer2(vec2 bits) {
      return 2.0 * abs(bits.x - bits.y) + bits.y;
    }

    float visibilityThreshold(vec2 pixel) {
      vec2 low = mod(pixel, 2.0);
      vec2 high = mod(floor(pixel * 0.5), 2.0);
      return (4.0 * bayer2(low) + bayer2(high) + 0.5) / 16.0;
    }
  #endif

  vec3 worldAtlasSample(vec2 cell, vec2 tileUv) {
    vec2 texel = floor(fract(tileUv) * worldCellSize) + 0.5;
    return texture2D(map, (cell * worldCellSize + texel) / worldAtlasSize).rgb;
  }
`;

export const worldSurfaceFragment = /* glsl */ `
  vec2 cell = floor(vMapUv + 0.5);
  vec3 albedo = worldAtlasSample(cell, vWorldTileUv);
  #ifdef USE_FOG
    vec2 footprint = fwidth(vWorldTileUv) * worldCellSize;
    if (vWorldFade > visibilityThreshold(floor(gl_FragCoord.xy))) discard;
    if (cell.y > worldEmissiveRow) {
      float detailFade = max(smoothstep(18.0, 30.0, vFogDepth),
        smoothstep(0.75, 2.1, max(footprint.x, footprint.y)));
      albedo = mix(albedo, texelFetch(worldTileAverages, ivec2(cell), 0).rgb, detailFade);
    }
  #endif
  // Lambert accumulated light on a white surface. Undo its 1/pi to set
  // thresholds in units of irradiance, independent of the atlas colour.
  float light = PI * dot(outgoingLight, vec3(0.2126, 0.7152, 0.0722));
  bool emissiveCell = cell.y == worldEmissiveRow;
  // Alpha 1 marks emissive pixels for the glow pass.
  worldNormalLight = vec4(normal * 0.5 + 0.5, emissiveCell ? 1.0 : clamp(light, 0.01, 0.99));
  if (emissiveCell) {
    outgoingLight = albedo * worldEmissiveBoost;
  } else {
    // Toon ramp (D30): the warm shadow colour blends into albedo, then the
    // brightest light lifts toward the warm sunlit swatch.
    vec3 shade = mix(albedo * 0.7, worldAtlasSample(worldShadowCell, vec2(0.0)), 0.2);
    outgoingLight = mix(shade, albedo, smoothstep(0.16, 0.74, light));
    vec3 warm = worldAtlasSample(worldWarmCell, vec2(0.0));
    outgoingLight = mix(outgoingLight, outgoingLight * warm * 1.12, smoothstep(0.78, 1.0, light) * 0.6);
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
    // Avoid a full-width stripe at the horizon where the flat ocean meets the sky.
    if (all(equal(cell, worldDeepWaterCell))) fogBand = haze;
    if (fogBand > 0.0) {
      outgoingLight = mix(outgoingLight, worldAtlasSample(worldFogCell, vec2(0.0)), fogBand);
    }
    if (fogBand == 1.0) worldNormalLight = vec4(0.0);
  #endif
  #include <opaque_fragment>
`;
