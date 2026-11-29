vec3 scene(vec2 uv, vec2 frag, float t){
  float ph=TAU*t;
  vec3 col = mix(vec3(.004,.0015,.0015), vec3(.075,.020,.005), pow(smoothstep(-.3,.55,uv.y),2.2));
  col += vec3(1.,.32,.06)*exp(-(.5-uv.y)/.32)*exp(-uv.x*uv.x/.5)*.20*(.86+.08*sin(ph*3.)+.06*sin(ph*5.+1.));
  for(int l=0;l<5;l++){
    float fl=float(l);
    float k=fl/4.;
    float cell = mix(.36,.055,k);
    float rad  = mix(.115,.0055,k);
    float soft = mix(.55,.08,k);
    float NR = l==0 ? 3. : (l==1 ? 4. : (l==2 ? 6. : (l==3 ? 8. : 18.)));
    float spd = l==4 ? 2. : 1.;
    float shift = spd*NR*t*cell;
    vec2 g = vec2(uv.x, uv.y+shift)/cell;
    vec2 ip=floor(g);
    for(int j=-1;j<=1;j++) for(int i=-1;i<=1;i++){
      vec2 c0_ = ip+vec2(float(i),float(j));
      vec2 c = vec2(c0_.x, mod(c0_.y,NR));
      float hh=hash12(c+fl*53.);
      vec2 r2=hash22(c+fl*29.);
      vec2 pos = vec2((c.x+.15+.7*r2.x)*cell + sin(ph*(1.+floor(r2.y*3.))+hh*30.)*cell*.09, (c0_.y+.15+.7*r2.y)*cell);
      float ys = pos.y - shift;
      float dens = mix(.55,.40,k)*(.30+.9*smoothstep(-.45,.5,ys));
      if(hh>dens) continue;
      float fade = smoothstep(-.58,-.05,ys)*smoothstep(.62,.30,ys);
      float rr = rad*(.45+.9*hash12(c*2.3+fl));
      vec2 dv = vec2(uv.x-pos.x, (uv.y-ys)*(l==4?.5:1.));
      float d = length(dv);
      float disc = smoothstep(rr, rr*(1.-soft), d);
      float ring = smoothstep(rr*(1.-soft*1.4), rr*(1.-soft*.4), d)*smoothstep(rr*1.02, rr*.9, d);
      float tw = .7+.3*sin(ph*(2.+floor(hh*6.))+hh*50.);
      float temp = hash12(c*7.7+fl);
      vec3 cc = mix(vec3(1.,.30,.05), vec3(1.,.66,.18), temp);
      cc = mix(cc, vec3(1.,.92,.7), pow(temp,6.)*(.4+.6*k));
      float br = mix(.075,1.7,pow(k,1.2));
      col += cc*(disc*.5+ring*.5)*fade*tw*br;
    }
  }
  return finish(col*1.0);
}