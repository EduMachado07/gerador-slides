vec3 scene(vec2 uv, vec2 frag, float t){
  gVigK = .06;
  vec2 p = uv*1.15 + vec2(1.3,6.2);
  float sh = fbmFlow(p*.7, vec2(.25,.20), t, 3);
  vec3 paper = mix(vec3(.945,.940,.945), vec3(.860,.865,.882), smoothstep(.30,.72,sh));
  float fib = pnoise(uv*vec2(520.,520.), vec2(2048.));
  float fib2 = pnoise(uv*vec2(110.,110.)+vec2(3.,7.), vec2(2048.));
  paper *= .955 + .055*fib + .035*fib2;
  vec2 pp = p*.90;
  vec2 q = vec2(fbmFlow(pp, vec2(.32,.40), t, 4), fbmFlow(pp + vec2(5.2,1.3), vec2(-.36,.30), t, 4));
  float ink = fbmFlow(pp + 2.4*q, vec2(.42,-.30), t, 5);
  float edge = smoothstep(.10,.95, length(uv*vec2(.72,1.0)));
  float field = ink + .55*edge - .20;
  float dens = smoothstep(.68, .68+.16, field);
  float rim = smoothstep(.0,.35,dens)*(1.-smoothstep(.35,.95,dens));
  float grain = pnoise(uv*vec2(150.,150.)+vec2(11.,3.), vec2(2048.));
  float thick = smoothstep(.35,1.,dens);
  vec3 inkc = mix(vec3(.80,.06,.10), vec3(.36,.03,.07), clamp(thick*.65 + (q.x-.45)*1.1, 0., 1.));
  vec3 col = mix(paper, inkc, dens*.92);
  col *= 1. - rim*.10;
  col = mix(col, paper*.96, dens*smoothstep(.40,.95,grain)*.16);
  // respingos ao redor das manchas
  float splMask = smoothstep(.68-.30, .68+.05, field);
  float spl = dotsLayer(uv, .05, .30, .0042, splMask, 1.) + dotsLayer(uv+vec2(.3,.7), .026, .30*.8, .0022, splMask, 2.);
  col = mix(col, vec3(.80,.06,.10)*.95, spl*.95);
  // poeira do papel
  float dust = dotsLayer(uv+vec2(.5,.2), .045, .22, .0016, 1., 3.);
  col = mix(col, vec3(.25,.25,.28), dust*.45);
  return col;
}
