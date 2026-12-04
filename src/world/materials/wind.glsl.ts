const windVertex = /* glsl */ `
  uniform float worldWindTime;
  attribute float worldWindWeight;

  vec2 worldWindLean() {
    if (worldWindWeight == 0.0) return vec2(0.0);
    vec2 root = instanceMatrix[3].xz;
    float wave = sin(dot(root, vec2(0.15, 0.092)) - worldWindTime * 1.45);
    float gust = sin(dot(root, vec2(0.04, -0.07)) - worldWindTime * 0.57);
    vec2 wind = vec2(0.014 * wave + 0.006 * gust, 0.009 * wave - 0.005 * gust);
    // Use the same wind direction in world space regardless of object yaw.
    return worldWindWeight * vec2(
      dot(normalize(instanceMatrix[0].xz), wind),
      dot(normalize(instanceMatrix[2].xz), wind)
    );
  }
`;

export function addWindToVertexShader(vertexShader: string) {
  return windVertex + vertexShader
    .replace("void main() {", "void main() {\nvec2 windLean = worldWindLean();")
    .replace("#include <beginnormal_vertex>", /* glsl */ `
      #include <beginnormal_vertex>
      // Inverse transpose of the horizontal shear keeps the light on the bent surface.
      objectNormal.y -= dot(objectNormal.xz, windLean) * min(2.0 * max(position.y, 0.0), 1.0);
    `)
    .replace("#include <begin_vertex>", /* glsl */ `
      #include <begin_vertex>
      float stem = max(position.y, 0.0);
      float base = min(stem, 0.5);
      transformed.xz += windLean * (stem - base + base * base);
    `);
}
