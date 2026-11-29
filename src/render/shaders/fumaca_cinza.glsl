vec3 scene(vec2 uv, vec2 frag, float t){
  vec2 sf = smokeField(uv + vec2(-.4,.2), t, 1.10, vec2(.45,-.40));
  float f = smoothstep(.20,.82, sf.x);
  vec3 c0 = vec3(.012,.013,.016), c1 = vec3(.075,.078,.088), c2 = vec3(.26,.265,.285), c3 = vec3(.70,.71,.74);
  vec3 col = mix(c0, c1, smoothstep(.0,.5,f));
  col = mix(col, c2, smoothstep(.38,.90,f));
  col = mix(col, c3, smoothstep(.75,1.0,f)*.50);
  return col;
}
