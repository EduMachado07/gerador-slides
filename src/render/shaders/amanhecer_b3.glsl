const float YH = .13;
const vec2 SUN2 = vec2(.14,.085);
vec3 skyAt(vec2 uv){
  vec2 d=uv-SUN2; float r=length(d);
  float h = clamp((YH-uv.y)/.58,0.,1.);
  vec3 sky = mix(vec3(1.,.50,.17), vec3(.90,.34,.38), smoothstep(0.,.25,h));
  sky = mix(sky, vec3(.34,.22,.52), smoothstep(.18,.50,h));
  sky = mix(sky, vec3(.035,.06,.24), smoothstep(.42,.95,h));
  sky += vec3(1.,.80,.48)*exp(-r*5.)*.70 + vec3(1.,.58,.25)*exp(-r*1.5)*.26;
  return sky;
}
float bird(vec2 p, float fp){
  float ax=abs(p.x), f=sin(fp);
  float y=-(.55*f)*ax+.26*ax*ax;
  float th=max(.075*(1.-ax/1.15)+.01,.003);
  return smoothstep(th+.03,th,abs(p.y-y))*step(ax,1.15);
}
vec3 scene(vec2 uv, vec2 frag, float t){
  float ph=TAU*t;
  vec2 d=uv-SUN2; float r=length(d);
  vec3 sky = skyAt(uv);
  sky += vec3(1.,.78,.45)*exp(-r*5.)*.06*sin(2.*ph);
  float ci = fbmFlow(vec2(uv.x*1.1, uv.y*7.)+vec2(4.,2.), vec2(.42,0.), t, 6);
  float cir = smoothstep(.52,.78,ci) * smoothstep(YH,-.35,uv.y);
  sky = mix(sky, mix(vec3(.50,.30,.55), vec3(1.,.66,.40), exp(-r*1.4)), cir*.40);
  float a=atan(d.y,d.x); vec2 ca=vec2(cos(a),sin(a));
  float rays = pow(vnoise(ca*6.+vec2(2.*sin(2.*ph),2.*cos(2.*ph))),2.3)+.5*pow(vnoise(ca*13.+vec2(cos(3.*ph),sin(3.*ph))),2.);
  sky += vec3(1.,.75,.45)*rays*exp(-r*2.)*(.15+.05*sin(3.*ph));
  sky += vec3(1.,.96,.85)*smoothstep(.020,.016,r)*2.;
  vec3 col = sky;
  if(uv.y > YH-.004){
    float dy = uv.y-YH+.02;
    float z = 1./max(dy,.012);
    vec2 P = vec2(uv.x*z, z)*1.05;
    int oc = z>9. ? 3 : (z>4. ? 4 : 6);
    float c0 = fbmFlow(P, vec2(.90,0.), t, oc);
    float c1 = fbmFlow(P+vec2(.10,.26), vec2(.90,0.), t, oc);
    float c2 = fbm(P*3.1+vec2(1.,3.),3);
    float dens = smoothstep(.36,.62,c0*.82+c2*.18);
    float lit = clamp((c0-c1)*9.+.48+(c2-.5)*.6,0.,1.);
    float sunx = exp(-pow((uv.x-SUN2.x)/(.14+.55*dy),2.));
    vec3 shadow = vec3(.16,.11,.30);
    vec3 warm = vec3(1.,.54,.24);
    vec3 cc = mix(shadow, warm, clamp(lit*(.45+.85*sunx)+.10*dens,0.,1.));
    cc += vec3(1.,.55,.28)*sunx*exp(-dy*2.5)*.30;
    cc *= mix(.50,1.,dens);
    vec3 hazec = skyAt(vec2(uv.x,YH-.004));
    float hz = 1.-exp(-z*.040);
    cc = mix(cc, hazec, hz*.85);
    col = mix(col, cc, smoothstep(0.,.010,uv.y-YH+.004));
  }
  // pássaros cruzando o céu
  for(int b=0;b<5;b++){
    float fb=float(b);
    float x0 = -.95 + 1.9*fract(t + .15 - fb*.022);
    float y0 = -.14 + .030*fb + .016*sin(ph+fb*1.9);
    float sz = .016 + .003*fract(fb*.53);
    col = mix(col, vec3(.09,.05,.08), bird((uv-vec2(x0, y0+.012*sin(2.*ph+fb)))/sz, TAU*(18.+float(b%3))*t + fb*1.7)*.75);
  }
  { float Lm=dot(col,vec3(.30,.59,.11)); col=mix(vec3(Lm),col,1.12); }
  return finish(col*.74);
}