// Glow pass (D30): soft halo around emissive pixels, flagged by normal-light alpha 1.

export const bloomExtractShader = /* glsl */ `
  uniform sampler2D sceneColor;
  uniform sampler2D sceneNormalLight;
  uniform vec2 sourceSize;
  uniform vec2 targetSize;

  void main() {
    // Average a 2 × 2 grid of source pixels in this footprint.
    vec2 footprint = sourceSize / targetSize;
    vec2 start = (gl_FragCoord.xy - 0.5) * footprint;
    vec3 sum = vec3(0.0);
    for (int y = 0; y < 2; y++) {
      for (int x = 0; x < 2; x++) {
        vec2 uv = (start + (vec2(x, y) + 0.5) * footprint * 0.5) / sourceSize;
        vec4 color = texture2D(sceneColor, uv);
        float emissive = step(0.995, texture2D(sceneNormalLight, uv).a);
        sum += color.rgb / max(color.a, 1.0 / 255.0) * emissive;
      }
    }
    gl_FragColor = vec4(sum * 0.25, 1.0);
  }
`;

export const bloomBlurShader = /* glsl */ `
  uniform sampler2D source;
  uniform vec2 direction;
  uniform vec2 targetSize;

  void main() {
    vec2 uv = gl_FragCoord.xy / targetSize;
    vec2 stepUv = direction / targetSize;
    vec3 sum = texture2D(source, uv).rgb * 0.227027;
    sum += (texture2D(source, uv + stepUv).rgb + texture2D(source, uv - stepUv).rgb) * 0.1945946;
    sum += (texture2D(source, uv + 2.0 * stepUv).rgb + texture2D(source, uv - 2.0 * stepUv).rgb) * 0.1216216;
    sum += (texture2D(source, uv + 3.0 * stepUv).rgb + texture2D(source, uv - 3.0 * stepUv).rgb) * 0.054054;
    sum += (texture2D(source, uv + 4.0 * stepUv).rgb + texture2D(source, uv - 4.0 * stepUv).rgb) * 0.016216;
    gl_FragColor = vec4(sum, 1.0);
  }
`;
