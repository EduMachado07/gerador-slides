const float Y0 = .14;
const vec2 SUN3 = vec2(.18,-.012);
vec3 skyL(vec2 uv, float t){
  float h = clamp((Y0-uv.y)/.70,0.,1.);
  vec3 c = mix(vec3(1.,.62,.28), vec3(.95,.42,.42), smoothstep(0.,.26,h));
  c = mix(c, vec3(.40,.26,.55), smoothstep(.18,.55,h));
  c = mix(c, vec3(.07,.11,.36), smoothstep(.40,.95,h));
  vec2 d=uv-SUN3; float r=length(d*vec2(.8,1.));
  c += vec3(1.,.78,.45)*exp(-r*4.5)*.45 + vec3(1.,.55,.26)*exp(-r*1.6)*.14;
  float cd = fbmFlow(vec2(uv.x*1.3,uv.y*5.5)+vec2(2.,4.), vec2(.34,0.), t, 5);
  float cm = smoothstep(.54,.80,cd)*smoothstep(Y0,-.25,uv.y);
  float prox = exp(-r*1.6);
  c = mix(c, mix(vec3(.38,.24,.50), vec3(1.,.66,.42), prox), cm*.45);
  c += vec3(1.,.92,.75)*smoothstep(.026,.018,r)*1.8;
  float m1 = Y0 - .085 - .075*fbm(vec2(uv.x*1.5+1.,2.),5);
  float m2 = Y0 - .040 - .050*fbm(vec2(uv.x*2.4+7.,3.),5);
  float rim1 = exp(-abs(uv.x-SUN3.x)*1.8);
  vec3 farc = vec3(.34,.24,.46) + vec3(1.,.55,.32)*rim1*.30*exp(-max(uv.y-m1,0.)/.012);
  vec3 nearc = vec3(.07,.06,.15) + vec3(1.,.50,.28)*rim1*.22*exp(-max(uv.y-m2,0.)/.010);
  c = mix(c, farc, smoothstep(0.,.003,uv.y-m1));
  float mist = fbmFlow(vec2(uv.x*2.,uv.y*8.), vec2(.55,0.), t, 4);
  c += vec3(1.,.72,.55)*smoothstep(.42,.80,mist)*exp(-abs(uv.y-(Y0-.05))/.05)*.22;
  c = mix(c, nearc, smoothstep(0.,.003,uv.y-m2));
  float mist2 = fbmFlow(vec2(uv.x*2.6+5.,uv.y*10.), vec2(-.45,0.), t, 4);
  c += vec3(.95,.66,.55)*smoothstep(.45,.82,mist2)*exp(-abs(uv.y-(Y0-.012))/.025)*.18;
  return c;
}
float reeds(vec2 uv, float ph){
  float a=0.;
  float edge = smoothstep(.30,.82,abs(uv.x));
  float ci = floor(uv.x*70.);
  for(int i=-1;i<=1;i++){
    float c = ci+float(i);
    float h1=hash11(c*1.3+4.), h2=hash11(c*2.7+9.), h3=hash11(c*5.1+2.);
    float xc = (c+h1)/70.;
    float H = (.10+.22*h2)*edge*(.6+.4*hash11(c*.37));
    float base = .52;
    float yy = (base-uv.y);
    if(yy<0.||yy>H) continue;
    float q = yy/H;
    float sway = sin(ph+h3*TAU)*.018*q*q + (h3-.5)*.05*q*q;
    float dx = abs(uv.x - (xc + sway));
    float th = .0016*(1.-q*.85)+.0003;
    a = max(a, smoothstep(th, th*.4, dx));
  }
  return a;
}
vec3 scene(vec2 uv, vec2 frag, float t){
  float ph=TAU*t;
  vec3 col;
  if(uv.y < Y0){
    col = skyL(uv,t);
  } else {
    float dy = uv.y-Y0;
    float rip = pnoise(vec2(uv.x*30.+sin(ph*2.+uv.y*8.)*1.5, uv.y*140.-14.*t+sin(ph*3.+uv.x*5.)*2.), vec2(4096.,14.));
    float rip2= pnoise(vec2(uv.x*70.+sin(ph*2.+uv.y*15.)*2., uv.y*300.-30.*t+cos(ph*2.+uv.x*5.)*3.), vec2(4096.,30.));
    float ringD = 0.; float ringB = 0.;
    for(int i=0;i<4;i++){
      float fi=float(i);
      vec2 cc = vec2(mix(-.55,.55,hash11(fi*3.7+1.)), Y0+.08+.22*hash11(fi*5.9+2.));
      float f = fract(t + fi*.25 + .07*fi);
      float R = .010 + .12*f;
      float dd = length(vec2(uv.x-cc.x, (uv.y-cc.y)*3.2));
      float prof = exp(-pow((dd-R)/(.006+.010*f),2.))*(1.-f)*(1.-f);
      ringD += prof*sin((dd-R)*180.);
      ringB += prof;
    }
    vec2 ru = vec2(uv.x+(rip-.5)*.009*(.3+dy*5.)+ringD*.006, Y0-dy*.95);
    vec3 rf = skyL(ru,t);
    vec3 deep = vec3(.020,.040,.080);
    float fres = mix(.88,.55,smoothstep(0.,.35,dy));
    col = mix(deep, rf, fres);
    float gw = .020+dy*.12;
    float glit = exp(-pow((uv.x-SUN3.x)/gw,2.))*(.30+1.0*smoothstep(.45,.9,rip))*(.5+.5*rip2)*(.80+.20*sin(ph*3.+rip*12.));
    col += vec3(1.,.74,.45)*glit*.40*exp(-dy*1.4);
    col += vec3(.95,.80,.70)*ringB*.10;
    float mw = fbmFlow(vec2(uv.x*2.2+3.,uv.y*14.), vec2(.50,0.), t, 4);
    col += vec3(.85,.62,.55)*smoothstep(.46,.82,mw)*exp(-dy/.05)*.16;
  }
  float rd = reeds(uv,ph);
  col = mix(col, vec3(.012,.014,.022) + vec3(.35,.18,.10)*.05, rd);
  { float Lm=dot(col,vec3(.30,.59,.11)); col=mix(vec3(Lm),col,1.22); }
  return finish(col*.66);
}