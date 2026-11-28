vec3 scene(vec2 uv, vec2 frag, float t){
  vec2 sf = smokeField(uv + vec2(.3,.1), t, 1.35, vec2(.50,-.55));
  float f = smoothstep(.22,.80, sf.x);
  vec3 c0 = vec3(.008,.002,.003), c1 = vec3(.110,.008,.012), c2 = vec3(.52,.035,.040), c3 = vec3(.95,.20,.12);
  vec3 col = mix(c0, c1, smoothstep(.0,.45,f));
  col = mix(col, c2, smoothstep(.35,.88,f));
  col = mix(col, c3, smoothstep(.78,1.0,f)*.55);
  col += vec3(.65,.22,.10)*smoothstep(.40,.95,sf.y)*.07;
  return col;
}
