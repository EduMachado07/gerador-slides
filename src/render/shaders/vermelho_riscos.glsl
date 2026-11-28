vec3 scene(vec2 uv, vec2 frag, float t){
  gVigK = .34;
  vec2 p = uv*.9 + vec2(2.1,3.3);
  float b = fbmFlow(p*.85, vec2(.30,.22), t, 4);
  vec3 col = mix(vec3(.56,.020,.030), vec3(.92,.095,.065), smoothstep(.20,.80,b));
  float bl = fbmFlow(p*1.1 + vec2(4.,1.), vec2(-.32,.30), t, 5);
  col = mix(col, vec3(1.0,.27,.15), smoothstep(.50,.84,bl)*.55);
  col *= .96 + .06*pnoise(uv*vec2(380.), vec2(2048.));
  // riscos de película: segmentos finos, quase verticais, que acendem e apagam em loop
  float scr = 0.;
  const float CS = .26;
  vec2 ip = floor(uv/CS);
  for(int j=-1;j<=1;j++) for(int i=-1;i<=1;i++){
    vec2 c = ip + vec2(float(i),float(j));
    float h = hash12(c*1.13 + 4.);
    if(h > .55) continue;
    vec2 r = hash22(c + 9.1);
    vec2 pos = (c + .1 + .8*r)*CS;
    float ang = (hash12(c+2.2)-.5)*.9 + (hash12(c+7.7) > .8 ? 1.2 : 0.);
    vec2 dir = vec2(sin(ang), cos(ang));
    float hl = .03 + .12*hash12(c+5.5);
    vec2 dd = uv - pos;
    float along = clamp(dot(dd,dir), -hl, hl);
    float dist = length(dd - dir*along);
    float k = hash12(c+3.3) > .5 ? 2. : 1.;
    float ph = fract(t*k + hash12(c+1.1));
    float on = smoothstep(.0,.12,ph)*(1.-smoothstep(.45,.62,ph));
    scr = max(scr, (1.-smoothstep(.0003,.0016,dist))*on*(.35+.65*hash12(c+8.8)));
  }
  col += vec3(1.,.82,.78)*scr*.55;
  float dust = dotsLayer(uv+vec2(1.3,.4), .035, .30, .0018, 1., 5.);
  col = mix(col, vec3(1.,.86,.80), dust*.55);
  return col;
}
