export const blitVertexShader = /* glsl */ `
  void main() {
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`;

export const blitFragmentShader = /* glsl */ `
  uniform sampler2D sceneColor;
  uniform vec2 origin;
  uniform vec2 scaledSize;

  void main() {
    gl_FragColor = texture2D(sceneColor, (gl_FragCoord.xy - origin) / scaledSize);
    gl_FragColor.rgb /= max(gl_FragColor.a, 1.0 / 255.0);
    #include <colorspace_fragment>
    #include <premultiplied_alpha_fragment>
  }
`;
