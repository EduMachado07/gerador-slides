const float YH = .08;
const float HC = 2.0;
const vec3 SUNDIR = vec3(.0994,.0447,.9940);
float bird(vec2 p, float fp){
  float ax=abs(p.x), f=sin(fp);
  float y=-(.55*f)*ax+.26*ax*ax;
  float th=max(.075*(1.-ax/1.15)+.01,.003);
  return smoothstep(th+.03,th,abs(p.y-y))*step(ax,1.15);
}
vec3 skyCol(vec3 rd, float t, int oc){
  float e = max(rd.y,0.);
  vec3 c = mix(vec3(1.,.44,.12), vec3(.82,.26,.34), smoothstep(0.,.10,e));
  c = mix(c, vec3(.28,.15,.44), smoothstep(.08,.34,e));
  c = mix(c, vec3(.03,.05,.20), smoothstep(.30,.85,e));
  float sd = max(dot(rd,SUNDIR),0.);
  c += vec3(1.,.74,.38)*(pow(sd,70.)*.45 + pow(sd,9.)*.12 + pow(sd,500.)*.9) + vec3(1.,.50,.18)*pow(sd,2.5)*.10;
  c += vec3(1.,.9,.7)*pow(sd,4000.)*3.0;
  vec2 cp = rd.xz/(rd.y+.10);
  float cd = fbmFlow(cp*vec2(.9,1.8)+vec2(3.,1.), vec2(.30,0.), t, oc);
  float cm = smoothstep(.46,.72,cd)*smoothstep(.01,.10,rd.y);
  float prox = pow(sd,3.);
  vec3 cc = mix(vec3(.14,.07,.22), vec3(1.,.50,.22), clamp(prox*1.3+.15*(1.-cd),0.,1.));
  c = mix(c, cc, cm*.78);
  return c;
}
vec3 sea(vec3 rd, float t){
  float thit = HC/(-rd.y);
  vec3 P = rd*thit;
  float foot = thit/(1.2*uRes.y);
  float h=0.; vec2 g=vec2(0.);
  for(int i=0;i<8;i++){
    float fi=float(i);
    float n = i==0?3.:(i==1?4.:(i==2?5.:(i==3?6.:(i==4?8.:(i==5?10.:(i==6?13.:17.))))));
    float w = TAU*n/12.625;
    float k = w*w/9.8;
    float a = .050/k;
    float ang = (fi-3.5)*.075 + .07*sin(fi*2.3);
    vec2 d = vec2(sin(ang), cos(ang));
    float ph = k*dot(d,P.xz) + TAU*n*t + fi*1.7;
    float fa = 1.-smoothstep(.25,.9,foot*k);
    h += a*sin(ph)*fa;
    g += a*k*cos(ph)*d*fa;
  }
  vec3 n3 = normalize(vec3(-g.x, 1., -g.y));
  float ff = smoothstep(50.,350.,thit);
  n3 = normalize(mix(n3, vec3(0.,1.,0.), ff*.85));
  vec3 r = reflect(rd, n3); r.y = max(r.y,.015);
  float cosv = clamp(dot(n3,-rd),0.,1.);
  float F = .02+.98*pow(1.-cosv,5.);
  vec3 refl = skyCol(normalize(r),t,4);
  vec3 deep = vec3(.012,.040,.052);
  float crest = smoothstep(-.1,.3,h/.25);
  vec3 body = deep + vec3(.02,.10,.09)*crest*(1.-ff);
  vec3 col = mix(body, refl, F);
  vec3 hz = skyCol(normalize(vec3(rd.x,.02,rd.z)),t,2);
  col = mix(col, hz, smoothstep(150.,3000.,thit)*.85);
  return col;
}
vec3 scene(vec2 uv, vec2 frag, float t){
  float ph=TAU*t;
  vec3 rd = normalize(vec3(uv.x, YH-uv.y, 1.2));
  vec3 col;
  if(rd.y>=0.) col = skyCol(rd,t,6); else col = sea(rd,t);
  for(int b=0;b<6;b++){
    float fb=float(b);
    float x0 = -.95 + 1.9*fract(t - fb*.020);
    float y0 = -.12 + .02*fb - .02*fract(fb*.37) + .018*sin(ph+fb*1.7);
    float sz = .016 + .004*fract(fb*.61);
    col = mix(col, vec3(.06,.03,.05), bird((uv-vec2(x0, y0+.015*sin(2.*ph+fb)))/sz, TAU*(16.+float(b%3))*t + fb*1.3)*.85);
  }
  { float Lm=dot(col,vec3(.30,.59,.11)); col=mix(vec3(Lm),col,1.12); }
  return finish(col*.70);
}