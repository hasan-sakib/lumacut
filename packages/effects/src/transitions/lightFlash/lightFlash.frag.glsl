uniform vec4 uColor;
uniform float uIntensity;

void main() {
  vec2 uv = imageUv();
  vec4 base = mix(A(uv), B(uv), smoothstep(0.35, 0.65, uProgress));
  // A bell around the cut, shifted and rescaled so it is exactly 0 at progress 0 and 1 (no pop
  // when the transition starts or ends) and 1 at the cut.
  float edge = exp(-4.0);
  float bell = (exp(-pow((uProgress - 0.5) * 4.0, 2.0)) - edge) / (1.0 - edge);
  float k = max(0.0, bell) * uIntensity;
  vec3 flash = uColor.rgb * k;
  outColor = vec4(base.rgb + flash * 0.8, min(1.0, base.a + k * 0.8));
}
