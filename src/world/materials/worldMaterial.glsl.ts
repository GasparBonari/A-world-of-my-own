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
`;

export const worldSurfaceFragment = /* glsl */ `
  vec2 cell = floor(vMapUv + 0.5);
  vec3 albedo = worldAtlasSample(cell, vWorldTileUv);
  // Lambert accumulated light on a white surface. Undo its 1/pi to set
  // thresholds in units of irradiance, independent of the atlas colour.
  float light = PI * dot(outgoingLight, vec3(0.2126, 0.7152, 0.0722));
  outgoingLight = albedo;
  if (cell.y == worldEmissiveRow) {
    outgoingLight *= worldEmissiveBoost;
  } else if (light < 0.65) {
    vec3 tint = worldAtlasSample(worldShadowCell, vec2(0.0));
    outgoingLight = light < 0.30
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
