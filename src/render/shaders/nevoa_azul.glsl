vec3 scene(vec2 uv, vec2 frag, float t){
  vec2 sf = smokeField(uv + vec2(.5,-.3), t, 1.0, vec2(-.40,.25));
  float base = smoothstep(.22,.80, sf.x);
  vec3 col = mix(vec3(.010,.030,.115), vec3(.045,.165,.440), base);
  float m = smoothstep(.40,.84, sf.x + .15*(sf.y-.3));
  col = mix(col, vec3(.50,.64,.88), m*.55);
  // geada: granulado fino, só onde há névoa; cintila em loop
  vec2 gp = uv*230.;
  float g1 = pnoise(gp, vec2(1024.)), g2 = pnoise(gp + vec2(37.,91.), vec2(1024.));
  float g = mix(g1, g2, .5+.5*sin(TAU*t));
  col += vec3(.70,.82,1.)*pow(g,5.)*(.04 + .45*m);
  col += vec3(.5,.7,1.)*pow(pnoise(uv*70.+vec2(5.,9.), vec2(1024.)),5.)*.08*m;
  return col;
}
