vec3 milkyWay(vec2 uv, float ph){
  vec2 p = rot(-0.62)*(uv-vec2(.05,-.08));
  vec2 o = .26*vec2(sin(ph),cos(ph));
  float band = exp(-pow(p.y/.19,2.));
  float core = exp(-pow((p.x+.08)/.55,2.));
  float n1 = fbm(p*vec2(3.,7.)+4.+o,6);
  float n2 = fbm(p*vec2(5.,14.)+11.-o*1.5,6);
  float dust = smoothstep(.46,.72,n2);
  float dens = band*(.30+.95*core)*(.40+1.0*n1);
  dens *= 1.-.78*dust*band;
  vec3 warm=vec3(.85,.76,.66), cool=vec3(.42,.58,.98);
  vec3 c = mix(cool,warm,smoothstep(.05,.8,core*band))*dens;
  vec2 cellp = floor(uv*680.);
  float h = hash12(cellp);
  float sp = step(.955, h);
  float tws = .65+.35*sin(ph*(1.+floor(h*40.-38.))+h*90.);
  c += vec3(.9,.92,1.)*sp*dens*.7*tws;
  return c;
}
float horizonY(float x){ return .31 + .05*fbm(vec2(x*2.4+3.,1.7),4) + .018*sin(x*3.3+1.2); }
vec3 scene(vec2 uv, vec2 frag, float t){
  gTW = 1.6; gK = 4.0;
  float ph = TAU*t;
  vec2 s0 = .0085*vec2(sin(ph+.6),cos(ph+.6));
  vec2 s1 = .0110*vec2(sin(ph),cos(ph));
  vec2 s2 = .0072*vec2(sin(ph+1.3),cos(ph+1.3));
  vec2 s3 = .0044*vec2(sin(ph+2.6),cos(ph+2.6));
  float hy = horizonY(uv.x);
  vec3 zen=vec3(.004,.009,.030), hor=vec3(.040,.085,.165);
  float g = smoothstep(-.5,.33,uv.y);
  vec3 sky = mix(zen,hor,pow(g,1.7));
  sky += vec3(.010,.032,.018)*exp(-pow((uv.y-.22)/.07,2.))*(.62+.38*sin(2.*ph+uv.x*4.));
  sky += vec3(.17,.09,.04)*exp(-pow((uv.x+.60)/.30,2.))*exp(-pow((uv.y-.35)/.13,2.))*.6;
  vec3 mw = milkyWay(uv+s0, ph);
  sky += mw*.30;
  float inband = clamp(length(mw)*2.2,0.,1.);
  // nuvens finas e altas que atravessam o céu (bloqueiam um pouco as estrelas)
  float wsp = fbmFlow(vec2(uv.x*1.5, uv.y*5.5)+vec2(6.,3.), vec2(1.1,0.), t, 5);
  float wm = smoothstep(.52,.82,wsp)*smoothstep(-.30,.28,uv.y)*.75;
  vec3 st = starLayer(uv+s1,.075,.14,1.15,1.,t);
  st += starLayer(uv+s2,.038,.22,.85,2.,t);
  st += starLayer(uv+s3,.019,.38+.30*inband,.48,3.,t);
  sky += st*(1.-.65*wm);
  sky += vec3(.050,.065,.095)*wm*.55;
  sky += meteor(uv,t,.08,vec2(.45,-.38),normalize(vec2(-.8,.45)),.22,.06);
  sky += meteor(uv,t,.33,vec2(-.30,-.42),normalize(vec2(.75,.5)),.18,.05)*.8;
  sky += meteor(uv,t,.57,vec2(.12,-.46),normalize(vec2(-.55,.6)),.20,.055)*.9;
  sky += meteor(uv,t,.82,vec2(-.58,-.30),normalize(vec2(.85,.35)),.16,.05)*.7;
  float below = max(hy-uv.y,0.);
  sky = mix(sky, vec3(.050,.066,.10), exp(-below/.06)*.35);
  float m = fbmFlow(vec2(uv.x*2.6, uv.y*10.), vec2(1.0,0.), t, 4);
  sky += vec3(.045,.060,.085)*smoothstep(.42,.80,m)*exp(-abs(uv.y-hy+.02)/.035)*.8;
  float edge = smoothstep(0.,.0035,uv.y-hy);
  float tex = vnoise(uv*vec2(90.,60.));
  vec3 gcol = vec3(.003,.0045,.010)+vec3(.002,.003,.005)*tex;
  gcol += vec3(.02,.03,.05)*exp(-max(uv.y-hy,0.)/.02)*.6;
  vec3 col = mix(sky,gcol,edge);
  return finish(col*.95);
}