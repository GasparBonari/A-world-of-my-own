import { oceanSwells } from "../water/surfPatch";
import { horizonColor } from "./horizon.glsl";
import { normalLightOutput } from "./post.glsl";

/** Terrain height and slope from the baked grid, on the terrain's own triangles. */
export const terrainFloor = /* glsl */ `
  uniform highp sampler2D heightTexture;
  uniform float gridMin;
  uniform float gridSpacing;

  vec2 seaFloor(vec2 point) {
    ivec2 last = textureSize(heightTexture, 0) - 1;
    vec2 grid = clamp((point - gridMin) / gridSpacing, vec2(0.0), vec2(last));
    ivec2 cell = min(ivec2(grid), last - 1);
    vec2 t = grid - vec2(cell);
    vec2 ne = texelFetch(heightTexture, cell + ivec2(1, 0), 0).rg;
    vec2 sw = texelFetch(heightTexture, cell + ivec2(0, 1), 0).rg;
    // Follow the terrain's northeast–southwest diagonal so the foam hugs the actual mesh.
    if (t.x + t.y <= 1.0) {
      vec2 nw = texelFetch(heightTexture, cell, 0).rg;
      return nw + (ne - nw) * t.x + (sw - nw) * t.y;
    }
    vec2 se = texelFetch(heightTexture, cell + ivec2(1, 1), 0).rg;
    return se + (sw - se) * (1.0 - t.x) + (ne - se) * (1.0 - t.y);
  }
`;

export const waterNoise = /* glsl */ `
  float hashPoint(vec2 point) {
    vec3 hash = fract(vec3(point.xyx) * 0.1031);
    hash += dot(hash, hash.yzx + 33.33);
    return fract((hash.x + hash.y) * hash.z);
  }

  float waterNoise(vec2 point) {
    vec2 cell = floor(point);
    vec2 blend = smoothstep(vec2(0.0), vec2(1.0), fract(point));
    return mix(
      mix(hashPoint(cell), hashPoint(cell + vec2(1.0, 0.0)), blend.x),
      mix(hashPoint(cell + vec2(0.0, 1.0)), hashPoint(cell + vec2(1.0)), blend.x), blend.y
    );
  }
`;

export const waterVertexShader = /* glsl */ `
  #include <fog_pars_vertex>
  uniform float waterTime;
  // The surf break (surfPatch.ts): lift, foam, face steepness and crest, zero outside the patch.
  attribute vec4 surf;
  varying vec3 vSurface;
  varying vec3 vViewPoint;
  varying vec4 vSurf;

  void main() {
    vec3 surface = (modelMatrix * vec4(position, 1.0)).xyz;
    surface.y += surf.x;
    vSurf = surf;
    #ifdef OCEAN_SWELL
      surface.y += ${oceanSwells.map(({ amplitude, x, z, speed }) =>
        `${amplitude} * sin(dot(surface.xz, vec2(${x}, ${z})) - waterTime * ${speed})`).join(" + ")};
    #endif
    vSurface = surface;
    vec4 mvPosition = viewMatrix * vec4(surface, 1.0);
    vViewPoint = mvPosition.xyz;
    #include <fog_vertex>
    gl_Position = projectionMatrix * mvPosition;
  }
`;

export const waterFragmentShader = /* glsl */ `
  #include <fog_pars_fragment>
  uniform sampler2D atlasTexture;
  uniform vec2 swatchUv[7];
  ${horizonColor}
  ${terrainFloor}
  uniform float texelsPerMetre;
  uniform float waterTime;
  uniform vec4 surfArea;
  varying vec3 vSurface;
  varying vec3 vViewPoint;
  varying vec4 vSurf;
  layout(location = 0) out vec4 waterColor;
  ${normalLightOutput}

  const int softFoam = 4;
  const int brightFoam = 5;

  vec3 swatch(int index) {
    return texture(atlasTexture, swatchUv[index]).rgb;
  }

  ${waterNoise}

  #ifdef OCEAN_FOAM
    uniform float rain;
    uniform float rainTime;

    // Raindrop rings (10.4): each 1.5 m cell takes a drop a second while it rains hard, at its own moment and spot.
    // They widen on the 10 fps sprite clock and on the two-texel grid, and return how fresh the ring is (0 for none).
    float rainRing(vec2 point) {
      const float cell = 1.5;
      vec2 id = floor(point / cell);
      float t = floor(rainTime * 10.0) / 10.0 + hashPoint(id);
      float drop = floor(t);
      float age = t - drop;
      if (age > 0.6 || hashPoint(id + drop * 17.0 + 0.5) > rain * 0.6) return 0.0;
      vec2 centre = (id + 0.25 + 0.5 * vec2(hashPoint(id + drop * 31.0), hashPoint(id - drop * 7.0))) * cell;
      float radius = 0.08 + age * 0.4;
      return abs(length(point - centre) - radius) < 0.07 ? 1.0 - age : 0.0;
    }

    vec3 shadeShallows(vec3 color, vec2 point, float depth, float shoreDistance, float footprint, float sets) {
      vec2 drift = vec2(0.31, -0.19) * waterTime;
      float crest = waterNoise(point * 0.16);
      float surf = waterNoise((point + drift) * vec2(0.31, 0.63));
      float edge = 0.6 + crest * 0.85 + surf * 0.55 + 0.20 * sin(waterTime * 0.72 + crest * 6.0);

      if (shoreDistance < edge) {
        bool bright = shoreDistance < edge * (0.42 + 0.58 * surf);
        return swatch(bright ? brightFoam : softFoam);
      }

      // The broken outer line drifts shoreward while its gaps move along the coast. The surf break's sets replace it.
      float wave = 0.5 + 0.5 * sin(shoreDistance * 0.93 + waterTime * 0.72 + crest * 4.8);
      if (shoreDistance < 10.0 && wave > 0.96 - min(footprint, 0.7) * 0.07 && surf > 0.42 && sets < 1.0) {
        float fade = (1.0 - smoothstep(7.0, 10.0, shoreDistance)) * (1.0 - smoothstep(0.65, 2.5, footprint)) * (1.0 - sets);
        return mix(color, swatch(softFoam), 0.82 * fade);
      }

      // Sparse lengthwise glints fade below the buffer's resolution and in deep water.
      float ripples = waterNoise((point - drift * 1.45) * vec2(0.42, 1.55));
      float glint = ripples > 0.82 ? 0.24 : ripples > 0.72 ? 0.10 : 0.0;
      float fade = (1.0 - smoothstep(2.0, 9.0, depth)) * (1.0 - smoothstep(0.25, 0.85, footprint));
      return mix(color, swatch(softFoam), glint * fade);
    }
  #endif

  void main() {
    vec3 normal = normalize(cross(dFdx(vViewPoint), dFdy(vViewPoint)));
    vec2 bed = seaFloor(vSurface.xz);
    // Depth below the resting sea, so passing waves don't shift the bands.
    float depth = max(0.0, vSurface.y - vSurf.x - bed.x);
    float bandDepth = depth;
    vec2 span = fwidth(vSurface.xz);
    float footprint = max(span.x, span.y);
    // Anchor animation to two-texel blocks at game scale. Fade the grid out once it is subpixel.
    float blockSize = 2.0 / texelsPerMetre;
    vec2 snapped = (floor(vSurface.xz / blockSize) + 0.5) * blockSize;
    vec2 point = mix(snapped, vSurface.xz, smoothstep(blockSize, 2.0 * blockSize, footprint));
    #ifdef OCEAN_FOAM
      if (depth < 9.0) bandDepth += 0.7 * (waterNoise(point * 0.18) - 0.5);
    #endif
    int band = bandDepth < 1.4 ? 3 : bandDepth < 4.2 ? 2 : bandDepth < 8.5 ? 1 : 0;
    // A wave's face darkens toward its foot and turns translucent turquoise under the lip.
    if (vSurf.z > 0.3) band = vSurf.w > 0.55 ? 3 : max(band - 1, 0);
    vec3 color = swatch(band);
    // The higher set crests read as a dark stripe offshore before their faces steepen. Seen low across the water, a
    // swell hides the bright sky behind it; from above, its face mostly reflects the sky. So the stripe holds at a
    // surfer's or beachgoer's grazing view and fades out as the view steepens toward the island overview.
    vec3 toWater = vSurface - cameraPosition;
    float grazing = 1.0 - smoothstep(0.15, 0.4, -toWater.y / length(toWater));
    if (vSurf.w > 0.56 && vSurf.x > 0.62 && vSurf.z < 0.28 && vSurf.y < 0.02) {
      color = mix(color, swatch(6), 0.55 * grazing);
    }
    #ifdef OCEAN_FOAM
      if (depth < 9.0) {
        // A shallow beach and a steep cliff both need a readable band at the waterline.
        float distanceFromShore = depth / max(bed.y, 0.15);
        vec2 inside = min(vSurface.xz - surfArea.xz, surfArea.yw - vSurface.xz);
        float sets = smoothstep(0.0, 12.0, min(inside.x, inside.y));
        color = shadeShallows(color, point, depth, distanceFromShore, footprint, sets);
      }
    #endif
    #ifdef OCEAN_FOAM
      // Rings are lost below the buffer's resolution.
      if (rain > 0.0 && footprint < 2.0 * blockSize) {
        float ring = rainRing(point);
        if (ring > 0.0) color = ring > 0.7 ? mix(color, swatch(brightFoam), 0.7) : mix(color, swatch(softFoam), 0.55);
      }
    #endif
    // Whitewater in two steps, ragged on the two-texel grid and churning as it travels.
    if (vSurf.y > 0.02) {
      float grain = waterNoise(point * 0.9 + vec2(0.0, waterTime * 0.8));
      if (vSurf.y > 0.55 + 0.35 * grain) color = swatch(brightFoam);
      else if (vSurf.y > 0.2 + 0.45 * grain) color = mix(color, swatch(softFoam), 0.85);
    }

    float haze = 0.0;
    #ifdef USE_FOG
      vec3 ray = vSurface - cameraPosition;
      float distanceToWater = length(ray);
      #ifdef FOG_EXP2
        haze = 1.0 - exp(-pow(fogDensity * distanceToWater, 2.0));
      #else
        haze = smoothstep(fogNear, fogFar * 1.65, distanceToWater);
      #endif
      float depression = -ray.y / distanceToWater;
      color = mix(color, horizonSea(atlasTexture, depression), haze);
    #endif
    waterColor = linearToOutputTexel(vec4(color, 1.0));
    // At grazing angles a pixel can span metres of water. Suppress false depth edges in the haze.
    worldNormalLight = haze < 0.5 ? vec4(normal * 0.5 + 0.5, 0.5) : vec4(0.0);
  }
`;
