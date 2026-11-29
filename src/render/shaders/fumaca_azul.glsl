vec3 scene(vec2 uv, vec2 frag, float t){
  vec2 sf = smokeField(uv, t, 1.15, vec2(.55,-.45));
  float f = smoothstep(.26,.86, sf.x);
  vec3 c0 = vec3(.004,.010,.040), c1 = vec3(.012,.075,.290), c2 = vec3(.040,.215,.610), c3 = vec3(.30,.54,.92);
  vec3 col = mix(c0, c1, smoothstep(.0,.5,f));
  col = mix(col, c2, smoothstep(.42,.92,f));
  col = mix(col, c3, smoothstep(.78,1.0,f)*.45);
  col += vec3(.18,.34,.75)*smoothstep(.25,.9,sf.y)*.09;
  return col;
}
