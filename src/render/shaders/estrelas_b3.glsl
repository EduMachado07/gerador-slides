const vec2 MOON = vec2(.40,-.22);
float cloudD(vec2 uv, float t){
  float a = fbmFlow(uv*vec2(1.5,3.4)+vec2(2.,5.), vec2(.40,0.), t, 6);
  float b = fbmFlow(uv*vec2(2.6,5.2)+vec2(9.,1.), vec2(.62,0.), t, 5);
  float d = a*.65 + b*.35;
  return smoothstep(.42,.74,d - .12*(uv.y+.1));
}
vec3 moonDisc(vec2 uv, float cl){
  float R=.062; vec2 q=(uv-MOON)/R; float r=length(q);
  if(r>1.) return vec3(0.);
  vec3 n=vec3(q,sqrt(1.-r*r));
  vec3 L=normalize(vec3(-.45,.28,.85));
  float diff=clamp(dot(n,L)*1.25+.05,0.,1.);
  float maria=smoothstep(.46,.62,fbm(q*2.6+5.,5));
  float cr=fbm(q*16.,4);
  float alb=1.-.42*maria+(cr-.5)*.22;
  float limb=pow(n.z,.35);
  return vec3(1.,.97,.90)*alb*diff*limb*(1.-cl*.85)*2.0;
}
vec3 skyB(vec2 uv, float t){
  float ph=TAU*t;
  vec3 zen=vec3(.004,.009,.030), hor=vec3(.030,.062,.135);
  float g=smoothstep(-.5,.2,uv.y);
  vec3 sky=mix(zen,hor,pow(g,1.5));
  float dm=length(uv-MOON);
  float pulse = 1.+.06*sin(2.*ph);
  sky += (vec3(.18,.26,.42)*exp(-dm*5.5)*.40 + vec3(.10,.16,.30)*exp(-dm*1.8)*.20)*pulse;
  vec2 s1=.0085*vec2(sin(ph),cos(ph)), s2=.0060*vec2(sin(ph+1.3),cos(ph+1.3));
  float cl=cloudD(uv,t);
  vec3 st=starLayer(uv+s1,.07,.11,1.0,1.,t)+starLayer(uv+s2,.034,.20,.6,2.,t)+starLayer(uv+s2*.5,.018,.28,.4,3.,t);
  sky += st*(1.-smoothstep(.0,.6,exp(-dm*2.)))*(1.-cl);
  vec2 tm = normalize(MOON-uv);
  float d1 = cloudD(uv+tm*.035,t);
  float rim = clamp((cl-d1)*3.2+.15,0.,1.);
  float prox = exp(-dm*2.6);
  vec3 body = vec3(.020,.032,.062)+vec3(.10,.13,.20)*prox*.9;
  vec3 silver = vec3(.55,.65,.85)*(.10+1.6*prox)*rim;
  vec3 ccol = body + silver;
  sky = mix(sky, ccol, cl*.92);
  sky += moonDisc(uv,cl);
  return sky;
}
// vagalumes: órbitas fechadas (ciclos inteiros) e piscadas suaves
vec3 fireflies(vec2 uv, float t){
  float ph=TAU*t; vec3 acc=vec3(0.);
  for(int i=0;i<16;i++){
    float fi=float(i);
    float h1=hash11(fi*1.7+3.), h2=hash11(fi*2.9+7.), h3=hash11(fi*4.1+11.);
    vec2 base = vec2(mix(-.78,.78,h1), mix(.20,.45,h2));
    float kx = 1.+floor(h3*3.), ky = 1.+floor(hash11(fi*5.3)*3.);
    vec2 pos = base + (.030+.040*h2)*vec2(sin(ph*kx+h3*TAU), cos(ph*ky+h1*TAU)*.7);
    float kb = 2.+floor(h1*4.);
    float bl = pow(.5+.5*sin(ph*kb+h2*TAU), 3.);
    float d = length(uv-pos);
    float s = .0022+.0012*h3;
    acc += vec3(.78,1.,.36)*(exp(-d*d/(2.*s*s)) + .25*exp(-d/.013))*bl*.85;
  }
  return acc;
}
vec3 scene(vec2 uv, vec2 frag, float t){
  gTW = 1.6; gK = 4.0;
  float ph=TAU*t;
  float y0=.17;
  float hill = y0 - .028 - .042*fbm(vec2(uv.x*2.2+1.,4.2),5) - .012*sin(uv.x*5.+.7);
  vec3 col;
  if(uv.y < y0){
    vec3 sk = skyB(uv,t);
    float m = fbmFlow(vec2(uv.x*2.2,uv.y*11.),vec2(.9,0.),t,4);
    sk += vec3(.05,.07,.10)*smoothstep(.45,.8,m)*exp(-abs(uv.y-y0+.01)/.03)*.7;
    vec3 hc = vec3(.004,.007,.014)+vec3(.02,.03,.05)*exp(-max(uv.y-hill,0.)/.012)*.5;
    col = mix(sk,hc,smoothstep(0.,.003,uv.y-hill));
  } else {
    float dy=uv.y-y0;
    float rip = pnoise(vec2(uv.x*34.+sin(ph*2.+uv.y*9.)*2.0, uv.y*150.-20.*t+sin(ph*3.+uv.x*6.)*2.5), vec2(4096.,20.));
    float rip2= pnoise(vec2(uv.x*80.+sin(ph*2.+uv.y*17.)*2., uv.y*320.-40.*t+cos(ph*2.+uv.x*5.)*3.), vec2(4096.,40.));
    vec2 ru = vec2(uv.x+(rip-.5)*.014*(.3+dy*5.), y0-dy*.9);
    vec3 rf = skyB(ru,t);
    float hillR = y0 - .028 - .042*fbm(vec2(ru.x*2.2+1.,4.2),5) - .012*sin(ru.x*5.+.7);
    rf = mix(rf, vec3(.004,.007,.014), smoothstep(0.,.003,ru.y-hillR));
    vec3 deep=vec3(.006,.016,.034);
    float fres = mix(.75,.35,smoothstep(0.,.3,dy));
    col = mix(deep, rf, fres);
    float gw = .014+dy*.10;
    float shim = .78+.22*sin(ph*3.+rip*14.);
    float glit = exp(-pow((uv.x-MOON.x)/gw,2.))*(.35+1.2*smoothstep(.45,.9,rip))*(.5+.5*rip2)*shim;
    col += vec3(.95,.92,.80)*glit*.55*exp(-dy*1.8);
  }
  col += fireflies(uv,t)*smoothstep(.12,.22,uv.y)*.9;
  return finish(col*.90);
}