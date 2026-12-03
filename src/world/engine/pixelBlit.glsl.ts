export const blitVertexShader = /* glsl */ `
  void main() {
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`;

export const blitFragmentShader = /* glsl */ `
  uniform sampler2D sceneColor;
  uniform vec2 origin;
  uniform vec2 scaledSize;

  #ifdef CAMERA_DISSOLVE
    uniform sampler2D previousColor;
    uniform vec2 previousOrigin;
    uniform vec2 previousScaledSize;
    uniform float pixelScale;
    uniform float dissolve;

    float bayer2(vec2 bits) {
      return 2.0 * abs(bits.x - bits.y) + bits.y;
    }

    float threshold(vec2 pixel) {
      vec2 low = mod(pixel, 2.0);
      vec2 high = mod(floor(pixel * 0.5), 2.0);
      return (4.0 * bayer2(low) + bayer2(high) + 0.5) / 16.0;
    }
  #endif

  void main() {
    vec2 position = gl_FragCoord.xy - origin;
    gl_FragColor = texture2D(sceneColor, position / scaledSize);
    #ifdef CAMERA_DISSOLVE
      if (dissolve < 1.0 && dissolve < threshold(floor(position / pixelScale))) {
        gl_FragColor = texture2D(previousColor, (gl_FragCoord.xy - previousOrigin) / previousScaledSize);
      }
    #endif
    gl_FragColor.rgb /= max(gl_FragColor.a, 1.0 / 255.0);
    #include <colorspace_fragment>
    #include <premultiplied_alpha_fragment>
  }
`;
