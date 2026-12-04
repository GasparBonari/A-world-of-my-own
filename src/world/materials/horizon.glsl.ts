export const horizonColor = /* glsl */ `
  uniform vec2 horizonUv;
  uniform vec2 distantSeaUv;

  vec3 horizonSea(sampler2D atlas, float depression) {
    vec3 haze = texture(atlas, horizonUv).rgb;
    vec3 sea = texture(atlas, distantSeaUv).rgb;
    return mix(haze, sea, smoothstep(0.0, 0.041, depression));
  }
`;
