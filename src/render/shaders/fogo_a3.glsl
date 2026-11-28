vec3 fireColor(float f){
  vec3 c = mix(vec3(.20,.012,.0), vec3(1.,.20,.012), smoothstep(.05,.40,f));
  c = mix(c, vec3(1.,.52,.08), smoothstep(.34,.72,f));
  c = mix(c, vec3(1.,.90,.58), smoothstep(.70,1.05,f));
  return c;
}
float flameAt(vec2 q, float ox, float hs, float seed, float t){
  float ph = TAU*t;
  vec2 p = vec2(q.x-ox-.030*sin(2.*ph+seed), q.y);
  float H = .66*hs*(1.+.05*sin(3.*ph+seed*1.3));
  float disp = (fbmFlow(vec2(p.x*2.0,p.y*1.2)+seed, vec2(0.,1.8), t, 4)-.5)*.55*smoothstep(0.,.5*hs,p.y);
  float x = p.x + disp;
  float k = clamp(p.y/H,0.,1.5);
  float n = fbmFlow(vec2(p.x*4.2+seed,p.y*1.15), vec2(0.,2.6), t+seed*.07, 6);
  float f = (1.-k)*1.25 - abs(x)*(1.9+2.4*k) + (n-.5)*1.7*(.30+.70*k);
  return max(f,0.);
}
vec3 scene(vec2 uv, vec2 frag, float t){
  float ph=TAU*t;
  vec2 q = vec2(uv.x, .5-uv.y);
  float fl = .86+.08*sin(ph*4.+1.)+.06*sin(ph*7.+2.)+.03*sin(ph*11.+.5);
  vec3 col = vec3(.006,.003,.002);
  col += vec3(1.,.34,.07)*exp(-q.y/.30)*exp(-q.x*q.x/.30)*.26*fl;
  float f = max(flameAt(q,0.,1.,3.,t), max(flameAt(q,-.30,.70,11.,t+.31)*.95, flameAt(q,.28,.78,23.,t+.62)*.95));
  f *= fl;
  float flame = smoothstep(.03,.26,f);
  col = mix(col, fireColor(f*1.05)*1.25, flame);
  col += vec3(1.,.5,.12)*smoothstep(.0,.6,f)*.07;
  float mound = .045+.04*fbm(vec2(q.x*7.,2.),4) + .05*exp(-q.x*q.x/.2);
  float inM = smoothstep(0.,.006,mound-q.y);
  float coal = smoothstep(.56,.72,fbm(vec2(uv.x*15.,uv.y*24.)+5.,5));
  float flick = .65+.35*sin(ph*3.+fbm(vec2(uv.x*6.,uv.y*9.),3)*12.);
  vec3 logc = vec3(.012,.006,.004)+vec3(1.,.26,.04)*coal*flick*1.3;
  logc += vec3(1.,.35,.08)*exp(-q.y*14.)*.30*fl;
  col = mix(col, logc, inM);
  for(int l=0;l<3;l++){
    float fl_=float(l);
    float cw = mix(.17,.10,fl_/2.);
    float spd = l==0 ? 1. : 2.;
    float cy = mix(.30,.20,fl_/2.);
    float NR = 5.;
    float sh = spd*(1.-t)*cy*NR;
    vec2 g = vec2(uv.x/cw, (q.y + sh)/cy);
    vec2 ip=floor(g);
    for(int j=-1;j<=1;j++) for(int i=-1;i<=1;i++){
      vec2 c0_ = ip+vec2(float(i),float(j));
      vec2 c = vec2(c0_.x, mod(c0_.y,NR));
      float hh = hash12(c+fl_*31.);
      if(hh>.58) continue;
      vec2 r2=hash22(c+fl_*17.);
      vec2 pos = vec2((c.x+.2+.6*r2.x)*cw + sin(ph*(1.+floor(r2.y*3.))+hh*20.)*.03, (c0_.y+.2+.6*r2.y)*cy - sh);
      float ys=pos.y;
      float fade = smoothstep(.62,.05,ys)*smoothstep(-.05,.06,ys);
      float dd = length(vec2(uv.x-pos.x, (q.y-ys)*.7));
      float rad = (.0035+.003*hash12(c*3.1+fl_))*(1.-.2*fl_);
      float tw = .6+.4*sin(ph*(3.+floor(hh*8.))+hh*40.);
      col += vec3(1.,.58,.18)*exp(-dd*dd/(2.*rad*rad))*fade*tw*1.4;
      col += vec3(1.,.4,.1)*exp(-dd/.012)*fade*tw*.06;
    }
  }
  return finish(col*1.0);
}