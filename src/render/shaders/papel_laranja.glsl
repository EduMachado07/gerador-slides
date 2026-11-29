vec3 scene(vec2 uv, vec2 frag, float t){
  gVigK = .06;
  vec2 p = uv*1.15 + vec2(1.3,6.2);
  float sh = fbmFlow(p*.7, vec2(.25,.20), t, 3);
  vec3 paper = mix(vec3(.965,.950,.920), vec3(.900,.880,.840), smoothstep(.30,.72,sh));
  float fib = pnoise(uv*vec2(520.,520.), vec2(2048.));
  float fib2 = pnoise(uv*vec2(110.,110.)+vec2(3.,7.), vec2(2048.));
  paper *= .955 + .055*fib + .035*fib2;
  vec2 pp = p*1.15;
  vec2 q = vec2(fbmFlow(pp, vec2(.32,.40), t, 4), fbmFlow(pp + vec2(5.2,1.3), vec2(-.36,.30), t, 4));
  float ink = fbmFlow(pp + 2.4*q, vec2(.42,-.30), t, 5);
  float edge = smoothstep(.10,.95, length(uv*vec2(.72,1.0)));
  float field = ink + .45*edge - .20;
  float dens = smoothstep(.76, .76+.16, field);
  float rim = smoothstep(.0,.35,dens)*(1.-smoothstep(.35,.95,dens));
  float grain = pnoise(uv*vec2(150.,150.)+vec2(11.,3.), vec2(2048.));
  float thick = smoothstep(.35,1.,dens);
  vec3 inkc = mix(vec3(1.,.33,.07), vec3(.85,.14,.05), clamp(thick*.65 + (q.x-.45)*1.1, 0., 1.));
  vec3 col = mix(paper, inkc, dens*.95);
  col *= 1. - rim*.10;
  col = mix(col, paper*.96, dens*smoothstep(.40,.95,grain)*.16);
  // respingos ao redor das manchas
  float splMask = smoothstep(.76-.30, .76+.05, field);
  float spl = dotsLayer(uv, .05, .70, .0042, splMask, 1.) + dotsLayer(uv+vec2(.3,.7), .026, .70*.8, .0022, splMask, 2.);
  col = mix(col, vec3(1.,.33,.07)*.95, spl*.95);
  // poeira do papel
  float dust = dotsLayer(uv+vec2(.5,.2), .045, .22, .0016, 1., 3.);
  col = mix(col, vec3(.25,.25,.28), dust*.45);
  return col;
}
