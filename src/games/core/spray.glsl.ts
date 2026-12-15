export const sprayVertex = /* glsl */ `
  attribute float age;
  varying vec2 spriteUv;
  flat varying float life;

  void main() {
    vec4 center = modelViewMatrix * vec4(position, 1.0);
    // A 12 by 8 texel billboard on the world's 16 texel grid.
    center.xy += (uv - 0.5) * vec2(0.75, 0.5);
    gl_Position = projectionMatrix * center;
    spriteUv = uv;
    life = 1.0 - age;
  }
`;

export const sprayFragment = /* glsl */ `
  uniform sampler2D atlas;
  uniform vec2 swatches[3];
  varying vec2 spriteUv;
  flat varying float life;
  layout(location = 0) out vec4 sprayColor;
  layout(location = 1) out vec4 worldNormalLight;

  void main() {
    vec2 grid = vec2(12.0, 8.0);
    vec2 p = (floor(spriteUv * grid) + 0.5) / grid * 2.0 - 1.0;
    float lobe = min(length((p + vec2(0.33, 0.13)) * vec2(1.3, 1.6)),
      length((p - vec2(0.25, 0.12)) * vec2(1.0, 1.25)));
    float fleck = abs(p.x + 0.69) + abs(p.y - 0.59) + 0.48;
    // The silhouette erodes in whole texels as the puff disperses; swatches run from underside to lit top.
    if (min(lobe, fleck) > 0.79 * life) discard;
    float top = p.y + 0.22 * p.x;
    int shade = top > 0.22 ? 2 : top < -0.22 ? 0 : 1;
    sprayColor = linearToOutputTexel(vec4(texture(atlas, swatches[shade]).rgb, 1.0));
    worldNormalLight = vec4(0.0);
  }
`;
