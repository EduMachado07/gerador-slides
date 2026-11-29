const vec2 SUN = vec2(.05,.17);
float cloudsA(vec2 uv, float t, float k, float sp){
  float a = fbmFlow(uv*vec2(1.3*k,3.6*k)+vec2(3.,7.), vec2(.14,0.)*sp, t, 6);
  float b = fbmFlow(uv*vec2(2.4*k,6.5*k)+vec2(8.,2.), vec2(.22,0.)*sp, t, 5);
  float d = a*.62+b*.38;
  return smoothstep(.45,.70,d - .22*(uv.y+.25));
}
vec3 dawnSky(vec2 uv){
  float h = clamp((SUN.y-uv.y)/.72,0.,1.);
  vec3 c = mix(vec3(1.,.58,.24), vec3(.86,.38,.44), smoothstep(0.,.32,h));
  c = mix(c, vec3(.30,.22,.46), smoothstep(.22,.62,h));
  c = mix(c, vec3(.05,.08,.22), smoothstep(.55,1.,h));
  vec2 d=uv-SUN; float r=length(vec2(d.x*.75,d.y));
  c += vec3(1.,.78,.42)*exp(-r*5.5)*.60 + vec3(1.,.55,.22)*exp(-r*1.7)*.24;
  return c;
}
float bird(vec2 p, float fp){
  float ax=abs(p.x), f=sin(fp);
  float y=-(.55*f)*ax+.26*ax*ax;
  float th=max(.075*(1.-ax/1.15)+.01,.003);
  return smoothstep(th+.03,th,abs(p.y-y))*step(ax,1.15);
}
vec3 scene(vec2 uv, vec2 frag, float t){
  float ph=TAU*t;
  vec3 sky = dawnSky(uv);
  vec2 d = uv-SUN; float r=length(d);
  float cl = cloudsA(uv,t,1.,2.3);
  float cl2 = cloudsA(uv+vec2(.5,.04),t+.33,1.6,2.8);
  float prox = exp(-r*1.5);
  vec2 toS = normalize(SUN-uv);
  float dl = cloudsA(uv+toS*.04,t,1.,2.3);
  float lit = clamp((cl-dl)*3.+.55,0.,1.)*prox + .15*prox;
  vec3 shadow = vec3(.16,.09,.26);
  vec3 litc = vec3(1.,.50,.26);
  vec3 ccol = mix(shadow, litc, clamp(lit*1.4,0.,1.));
  ccol = mix(ccol, vec3(1.,.82,.6), clamp((1.-cl)*prox*.6,0.,1.)*.4);
  sky = mix(sky, ccol, cl*.80);
  float lit2 = clamp(prox*1.2,0.,1.);
  sky = mix(sky, mix(vec3(.26,.18,.34), vec3(1.,.55,.30), lit2), cl2*.45);
  float a = atan(d.y,d.x);
  vec2 ca = vec2(cos(a),sin(a));
  float rays = pow(vnoise(ca*7.+vec2(2.*sin(2.*ph),2.*cos(2.*ph))),2.2) + .6*pow(vnoise(ca*15.+3.+vec2(cos(3.*ph),sin(3.*ph))),2.);
  sky += vec3(1.,.72,.40)*rays*exp(-r*2.2)*(.17+.05*sin(3.*ph));
  sky += vec3(1.,.70,.35)*exp(-r*4.)*.06*sin(2.*ph);
  vec3 col = sky;
  for(int i=0;i<4;i++){
    float fi=float(i);
    float base = .21+fi*.085;
    float ry = ridgeY(uv.x, base, .09+fi*.018, 2.0+fi*.7, 3.+fi*5.);
    float depth = fi/3.;
    vec3 haze = vec3(.78,.40,.34);
    vec3 deepc = vec3(.010,.008,.022);
    vec3 mc = mix(haze*.62, deepc, pow(depth,.55));
    float mist = fbmFlow(vec2(uv.x*2.+fi,uv.y*9.),vec2(.65+.25*fi,0.),t,4);
    float above = max(ry-uv.y,0.);
    col += vec3(1.,.62,.32)*smoothstep(.45,.8,mist)*exp(-above/.04)*(.13-.025*fi)*(1.-smoothstep(0.,.003,uv.y-ry));
    float rim = exp(-max(uv.y-ry,0.)/.010)*exp(-abs(uv.x-SUN.x)*1.4)*(1.-.25*fi);
    vec3 mcol = mc + vec3(1.,.55,.25)*rim*.7;
    col = mix(col, mcol, smoothstep(0.,.003,uv.y-ry));
  }
  // bando principal
  for(int b=0;b<7;b++){
    float fb=float(b);
    float x0 = -.95 + 1.9*fract(t - fb*.018);
    float y0 = -.12 + .07*fb*.35 + .020*sin(ph+fb*1.7) - .03*fract(fb*.37);
    float sz = .020 + .004*fract(fb*.61);
    col = mix(col, vec3(.05,.03,.05), bird((uv-vec2(x0, y0+.02*sin(2.*ph+fb)))/sz, TAU*(16.+float(b%3))*t + fb*1.3)*.85);
  }
  // segundo bando, mais alto e mais distante
  for(int b=0;b<5;b++){
    float fb=float(b);
    float x0 = -.95 + 1.9*fract(t + .5 - fb*.026);
    float y0 = -.24 + .028*fb + .014*sin(2.*ph+fb*2.1);
    float sz = .011 + .002*fract(fb*.43);
    col = mix(col, vec3(.07,.05,.08), bird((uv-vec2(x0, y0))/sz, TAU*(20.+float(b%3))*t + fb*2.)*.70);
  }
  { float Lm=dot(col,vec3(.30,.59,.11)); col=mix(vec3(Lm),col,1.15); }
  return finish(col*.80);
}