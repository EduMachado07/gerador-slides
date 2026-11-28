#version 300 es
precision highp float;
uniform float uT;        // fase do loop em [0,1)
uniform vec2  uRes;
uniform float uSeed;
out vec4 fragColor;
#define TAU 6.28318530718
float hash11(float p){ p = fract(p*.1031); p *= p+33.33; p *= p+p; return fract(p); }
float hash12(vec2 p){ vec3 p3 = fract(vec3(p.xyx)*.1031); p3 += dot(p3,p3.yzx+33.33); return fract((p3.x+p3.y)*p3.z); }
vec2  hash22(vec2 p){ vec3 p3 = fract(vec3(p.xyx)*vec3(.1031,.1030,.0973)); p3 += dot(p3,p3.yzx+33.33); return fract((p3.xx+p3.yz)*p3.zy); }
float vnoise(vec2 p){ vec2 i=floor(p), f=fract(p); vec2 u=f*f*(3.-2.*f);
  return mix(mix(hash12(i),hash12(i+vec2(1,0)),u.x), mix(hash12(i+vec2(0,1)),hash12(i+vec2(1,1)),u.x), u.y); }
const mat2 M2 = mat2(1.6,1.2,-1.2,1.6);
float fbm(vec2 p, int oct){ float a=.5, s=0.; for(int i=0;i<8;i++){ if(i>=oct) break; s+=a*vnoise(p); p=M2*p; a*=.5; } return s; }
// fluxo em loop: desloca o domínio ao longo de 'dir' e mistura duas fases defasadas em meio ciclo
vec2 flowA(float t){ return vec2(fract(t)); }
mat2 rot(float a){ float c=cos(a), s=sin(a); return mat2(c,-s,s,c); }
vec3 aces(vec3 x){ return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.); }

vec3 finish(vec3 c){ return pow(aces(c), vec3(1./2.2)); }
float tri(float x){ return 1.-abs(2.*fract(x)-1.); }
// ruido fbm que flui em 'dir' por ciclo, em loop perfeito (duas fases defasadas em meio ciclo)
float fbmFlow(vec2 p, vec2 dir, float t, int oct){
  float p1=fract(t), p2=fract(t+.5);
  float w1=tri(t), w2=tri(t+.5);
  return fbm(p-dir*p1,oct)*w1 + fbm(p-dir*p2,oct)*w2;
}
float gTW = 1.0; float gK = 0.0;
// camada de estrelas: cell=tamanho da celula, dens=probabilidade, br=brilho, id=semente
vec3 starLayer(vec2 uv, float cell, float dens, float br, float id, float t){
  vec2 ip = floor(uv/cell); vec3 col = vec3(0.);
  float px = 1.0/800.0;   // tamanho de pixel de referência (800p): o visual não muda com a resolução
  for(int j=-1;j<=1;j++) for(int i=-1;i<=1;i++){
    vec2 c = ip + vec2(float(i),float(j));
    if(hash12(c + id*13.7) > dens) continue;
    vec2 r = hash22(c + id*7.1);
    vec2 pos = (c + .15 + .7*r)*cell;
    float mag = hash12(c*1.37 + id*3.3);
    float b = br*(0.12 + 0.88*pow(mag,3.0));
    float k = 1.0 + floor(hash12(c+id)*(3.0+gK));
    float tw = 1. + 0.30*gTW*sin(TAU*(k*t + hash12(c*2.1))) + 0.12*gTW*sin(TAU*(2.*k*t + hash12(c*3.7)));
    float d = length(uv-pos);
    float sig = (0.55 + 0.55*mag)*px*1.1;
    float core = exp(-d*d/(2.*sig*sig));
    float halo = exp(-d*d/(2.*pow(px*3.2,2.)))*0.22*pow(mag,5.);
    float tc = hash12(c*5.1+id);
    vec3 sc = mix(vec3(.65,.78,1.), vec3(1.,.93,.82), smoothstep(.2,.8,tc));
    sc = mix(sc, vec3(1.,.72,.5), smoothstep(.88,1.,tc));
    col += sc*(core+halo)*b*tw;
  }
  return col;
}
vec3 meteor(vec2 uv, float t, float t0, vec2 p0, vec2 dir, float len, float dur){
  float u = (t-t0)/dur;
  if(u<0.||u>1.) return vec3(0.);
  vec2 head = p0 + dir*u*len*1.6;
  vec2 d = uv-head;
  float along = dot(d,-dir);
  float perp = dot(d,vec2(-dir.y,dir.x));
  float tail = step(0.,along)*exp(-along/(len*.30))*step(along,len);
  float line = exp(-perp*perp/(2.*pow(.0009,2.)));
  float headG = exp(-dot(d,d)/(2.*pow(.0016,2.)));
  return vec3(.85,.93,1.)*(tail*line*.9 + headG*1.4)*sin(u*3.14159);
}
float ridgeY(float x, float base, float amp, float freq, float seed){
  return base + amp*(fbm(vec2(x*freq+seed, seed*1.7),5)-.5)*2.;
}


// ruido de valor periodico com periodo P (em celulas): translacao por P = loop perfeito, sem fusao de fases
float pnoise(vec2 p, vec2 P){ vec2 i=floor(p), f=fract(p); vec2 u=f*f*(3.-2.*f);
  vec2 a=mod(i,P), b=mod(i+vec2(1,0),P), c=mod(i+vec2(0,1),P), d=mod(i+vec2(1,1),P);
  return mix(mix(hash12(a),hash12(b),u.x), mix(hash12(c),hash12(d),u.x), u.y); }
// fbm periodico: P1 = periodo da 1a oitava (inteiro); cada oitava dobra frequencia e periodo
float pfbm(vec2 p, vec2 P, int oct){ float a=.5, s=0.; for(int i=0;i<6;i++){ if(i>=oct) break; s+=a*pnoise(p+float(i)*7.3,P); p*=2.; P*=2.; a*=.5; } return s; }

float gVigK = .38;   // força da vinheta (cenas claras reduzem)
// ---- v41: fumaça/tinta em loop perfeito ----
// campo de fumaça por dobra de domínio; cada fbmFlow desloca 'dir' por ciclo e mistura duas fases defasadas (sem emenda)
vec2 smokeField(vec2 uv, float t, float sc, vec2 dir){
  vec2 p = uv*sc + vec2(3.7, 1.9);
  vec2 q = vec2(fbmFlow(p, dir*.7, t, 4), fbmFlow(p + vec2(5.2,1.3), dir*vec2(-.6,.8), t, 4));
  vec2 r2 = vec2(fbmFlow(p + 3.0*q + vec2(1.7,9.2), dir*.5, t, 4), fbmFlow(p + 3.0*q + vec2(8.3,2.8), dir*vec2(.8,-.5), t, 4));
  float f = fbmFlow(p + 3.2*r2, dir, t, 5);
  float fine = fbmFlow(p*2.6 + 4.0*r2 + vec2(9.1,2.3), dir*1.2, t, 4);
  f += .17*(fine - .5);
  return vec2(f, length(q - r2));
}
// pontos aleatórios (poeira/respingos): densidade 'dens', raio 'rad'; 'mask' (0..1) faz cada ponto crescer suavemente
float dotsLayer(vec2 uv, float cell, float dens, float rad, float mask, float id){
  vec2 ip = floor(uv/cell); float acc = 0.;
  for(int j=-1;j<=1;j++) for(int i=-1;i<=1;i++){
    vec2 c = ip + vec2(float(i),float(j));
    float h = hash12(c + id*17.3);
    if(h > dens) continue;
    vec2 r = hash22(c + id*5.7);
    vec2 pos = (c + .1 + .8*r)*cell;
    float rr = rad*(.35 + 1.1*hash12(c*1.7 + id))*smoothstep(h*.4, h*.4 + .35, mask);
    if(rr < 1e-5) continue;
    float d = length(uv-pos);
    acc = max(acc, 1. - smoothstep(rr*.55, rr, d));
  }
  return acc;
}

vec3 scene(vec2 uv, vec2 frag, float t);
void main(){
  vec2 frag = gl_FragCoord.xy;
  vec2 uv = (frag - .5*uRes) / uRes.y;   // y em [-.5,.5], x em [-.8,.8] aprox
  uv.y = -uv.y;                           // y para baixo
  float t = uT;
  vec3 c = scene(uv, frag, t);
  // vinheta suave e grão fino (também funciona como dither contra faixas no escuro)
  float v = smoothstep(1.25,.25,length(uv*vec2(.8,1.0)));
  c *= mix(1.-gVigK,1.,v);
  float g = hash12(frag + vec2(uSeed*17.0, floor(t*977.0))) - .5;
  c += g*0.012;
  fragColor = vec4(clamp(c,0.,1.),1.);
}