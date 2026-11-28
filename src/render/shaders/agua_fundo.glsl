float caustic(vec2 pin, float ph){
  vec2 p = pin*TAU - 250.;
  vec2 i = p; float c = 1.; float inten = .006;
  for(int n=0;n<4;n++){
    float m = n==0?1.:(n==1?-1.:(n==2?1.:2.));
    float tt = ph*m + float(n)*1.3;
    i = p + vec2(cos(tt-i.x)+sin(tt+i.y), sin(tt-i.y)+cos(tt+i.x));
    c += 1./length(vec2(p.x/(sin(i.x+tt)/inten), p.y/(cos(i.y+tt)/inten)));
  }
  c /= 4.;
  c = 1.17 - pow(c,1.4);
  return pow(abs(c),8.);
}
vec3 snowLayer(vec2 uv, float cell, float dens, float rad, vec2 dir, float t, float id){
  vec3 acc=vec3(0.);
  for(int k=0;k<2;k++){
    float pk = k==0 ? fract(t) : fract(t+.5);
    float wk = k==0 ? tri(t) : tri(t+.5);
    vec2 q = uv - dir*pk;
    vec2 ip = floor(q/cell);
    for(int j=-1;j<=1;j++) for(int i=-1;i<=1;i++){
      vec2 c = ip+vec2(float(i),float(j));
      float hh = hash12(c+id*17.+float(k)*31.);
      if(hh>dens) continue;
      vec2 r = hash22(c+id*9.+float(k)*13.);
      vec2 pos = (c+.15+.7*r)*cell;
      float d = length(q-pos);
      float tw = .65+.35*sin(TAU*(1.+floor(hh/dens*3.))*t + hh*40.);
      acc += vec3(.70,.95,.95)*exp(-d*d/(2.*rad*rad))*wk*tw;
    }
  }
  return acc;
}
vec3 bubbles(vec2 uv, float cell, float NR, float dens, float rad, float t, float id){
  vec3 acc=vec3(0.);
  float ph=TAU*t;
  float shift = NR*cell*t;
  vec2 g = vec2(uv.x, uv.y+shift)/cell;
  vec2 ip=floor(g);
  for(int j=-1;j<=1;j++) for(int i=-1;i<=1;i++){
    vec2 c0_ = ip+vec2(float(i),float(j));
    vec2 c = vec2(c0_.x, mod(c0_.y,NR));
    float hh=hash12(c+id*53.);
    if(hh>dens) continue;
    vec2 r2=hash22(c+id*29.);
    float wob = sin(ph*(1.+floor(r2.y*3.))+hh*30.)*cell*.10;
    vec2 pos = vec2((c.x+.15+.7*r2.x)*cell + wob, (c0_.y+.15+.7*r2.y)*cell);
    float ys = pos.y - shift;
    float rr = rad*(.5+.9*hash12(c*2.3+id));
    vec2 dv = vec2(uv.x-pos.x, uv.y-ys);
    float d = length(dv);
    float rim = smoothstep(rr*.78, rr*.96, d)*smoothstep(rr*1.08, rr*.96, d);
    float inner = smoothstep(rr, rr*.2, d)*.10;
    float hl = exp(-length(dv-vec2(-.35,-.35)*rr)/(rr*.28))*.55;
    float fade = smoothstep(-.52,-.30,ys)*smoothstep(.55,.20,ys);
    acc += vec3(.80,1.,1.)*(rim*.55+inner+hl*.5)*fade;
  }
  return acc;
}
float fish(vec2 p, float wag){
  float body = smoothstep(1.,.80, length(p*vec2(1./.55,1./.20)));
  float tx = -p.x-.42;
  float tw = step(0.,tx)*step(tx,.55);
  float yy = p.y - sin(wag - tx*6.)*tx*.35;
  float tail = tw*smoothstep(tx*.55+.02, tx*.55-.03, abs(yy));
  return max(body, tail);
}
vec3 scene(vec2 uv, vec2 frag, float t){
  float ph=TAU*t;
  float d = clamp(uv.y+.5,0.,1.);
  vec3 cTop=vec3(.16,.62,.68), cMid=vec3(.03,.27,.42), cBot=vec3(.005,.045,.12);
  vec3 col = mix(cTop,cMid,smoothstep(0.,.55,d));
  col = mix(col,cBot,smoothstep(.40,1.,d));
  float A = .32 + .035*sin(ph);
  float u = uv.x*cos(A) - uv.y*sin(A);
  float R1 = fbmFlow(vec2(u*5.5, uv.y*.5+3.), vec2(.9,0.), t, 4);
  float R2 = fbmFlow(vec2(u*11., uv.y*.7+9.), vec2(-1.2,0.), t, 3);
  float rays = smoothstep(.40,.80,R1)*.8 + smoothstep(.45,.85,R2)*.5;
  float rfall = exp(-d*1.9)*smoothstep(0.,.10,d);
  col += vec3(.45,.95,.90)*rays*rfall*.60*(.85+.15*sin(ph*2.+u*6.));
  float sf = smoothstep(.20,0.,d);
  float cs = caustic(uv*vec2(4.,7.)+vec2(0.,2.), ph);
  col += vec3(.30,.80,.78)*sf*.45 + vec3(.80,1.,.95)*cs*sf*.9;
  vec3 fp = vec3(0.);
  fp += snowLayer(uv, .16, .45, .0030, vec2(.05,-.12), t, 1.)*.9;
  fp += snowLayer(uv, .09, .50, .0020, vec2(-.03,-.08), t, 2.)*.7;
  fp += snowLayer(uv, .22, .40, .0050, vec2(.08,-.16), t, 3.)*.8;
  col += fp*(.5+.5*smoothstep(0.,.5,d))*.9;
  col += bubbles(uv, .26, 5., .16, .016, t, 1.)*.9;
  col += bubbles(uv, .18, 7., .12, .008, t, 2.)*.7;
  for(int i=0;i<9;i++){
    float fi=float(i);
    float x0 = -1.05 + 2.1*fract(t - fi*.017);
    float y0 = .04 + .09*sin(fi*2.1+1.) + .018*sin(ph+fi*1.3);
    float sz = .046 + .008*fract(fi*.43);
    vec2 p = (uv - vec2(x0,y0 + .03*fi*.15))/sz;
    float fsh = fish(p, TAU*4.*t + fi*1.1);
    col = mix(col, col*.22 + vec3(.0,.02,.04), fsh*.65);
  }
  return finish(col*.95);
}