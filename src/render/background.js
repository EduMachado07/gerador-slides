/* render/background.js — Desenho do fundo: mídia, textura e cena.
   Código da v51 (index.html, commit ea122ef), separado em módulos na Etapa 1. */
import { SCENES_BY_KEY } from '../core/scenes.js';
import { SceneGL } from './sceneGL.js';
import { seededRandom } from '../core/layout.js';

/* =========================================================================
   CANVAS DRAWING (background + rotated, staggered, mixed bold/script text)
   ========================================================================= */
export function drawCover(ctx, media, w, h){
  var mw = media.videoWidth || media.naturalWidth || (media.tagName === 'CANVAS' ? media.width : 0) || 0;
  var mh = media.videoHeight || media.naturalHeight || (media.tagName === 'CANVAS' ? media.height : 0) || 0;
  if(!mw || !mh) return;
  var scale = Math.max(w/mw, h/mh);
  var dw = mw*scale, dh = mh*scale;
  ctx.drawImage(media, (w-dw)/2, (h-dh)/2, dw, dh);
}
export var TEXTURE_PRESETS = [
  {key:'paper', label:'Papel'},
  {key:'grain', label:'Grão'},
  {key:'gradient', label:'Gradiente'},
  {key:'ember', label:'Brasa (vermelho)'}
];
export function drawTexture(ctx, w, h, variant, seed){
  if(variant === 'grain'){
    ctx.fillStyle = '#111318'; ctx.fillRect(0,0,w,h);
    var n2 = Math.round(w*h/900);
    for(var j=0;j<n2;j++){
      var gx = seededRandom(seed+j*2.3)*w;
      var gy = seededRandom(seed+j*9.1)*h;
      var ga = seededRandom(seed+j*4.4)*0.10;
      ctx.fillStyle = 'rgba(255,255,255,'+ga.toFixed(2)+')';
      ctx.fillRect(gx,gy,1.4,1.4);
    }
  } else if(variant === 'gradient'){
    var hue1 = seededRandom(seed)*360;
    var hue2 = (hue1 + 80 + seededRandom(seed+1)*80) % 360;
    var g = ctx.createLinearGradient(0,0,w,h);
    g.addColorStop(0,'hsl('+hue1.toFixed(0)+',45%,16%)');
    g.addColorStop(1,'hsl('+hue2.toFixed(0)+',40%,12%)');
    ctx.fillStyle=g; ctx.fillRect(0,0,w,h);
  } else if(variant === 'ember'){
    ctx.fillStyle = '#140607'; ctx.fillRect(0,0,w,h);
    var eg = ctx.createRadialGradient(w/2,h*0.45,h*0.05, w/2,h*0.5,h*0.8);
    eg.addColorStop(0,'rgba(120,28,22,0.75)');
    eg.addColorStop(1,'rgba(10,2,3,0)');
    ctx.fillStyle = eg; ctx.fillRect(0,0,w,h);
    var ne = Math.round(w*h/260);
    for(var k=0;k<ne;k++){
      var ex = seededRandom(seed+k*2.7)*w;
      var ey = seededRandom(seed+k*6.1)*h;
      var er = seededRandom(seed+k*3.3)*2.2+0.4;
      var ea = seededRandom(seed+k*8.9)*0.18;
      ctx.fillStyle = 'rgba('+(90+Math.round(seededRandom(seed+k)*60))+',20,18,'+ea.toFixed(2)+')';
      ctx.beginPath(); ctx.arc(ex,ey,er,0,Math.PI*2); ctx.fill();
    }
  } else { // 'paper' (default)
    ctx.fillStyle = '#d8d5cf'; ctx.fillRect(0,0,w,h);
    var grad = ctx.createRadialGradient(w/2,h/2,h*0.2, w/2,h/2, h*0.75);
    grad.addColorStop(0,'rgba(255,255,255,0.15)');
    grad.addColorStop(1,'rgba(0,0,0,0.3)');
    ctx.fillStyle=grad; ctx.fillRect(0,0,w,h);
    var n = Math.round(w*h/1800);
    for(var i=0;i<n;i++){
      var rx = seededRandom(seed+i*3.1)*w;
      var ry = seededRandom(seed+i*7.7)*h;
      var r = seededRandom(seed+i*1.3)*1.6+0.3;
      var a = seededRandom(seed+i*5.5)*0.25;
      ctx.fillStyle = 'rgba(40,35,30,'+a.toFixed(2)+')';
      ctx.beginPath(); ctx.arc(rx,ry,r,0,Math.PI*2); ctx.fill();
    }
  }
}
export function fontStringFor(fontDef, size){
  return fontDef.weight + ' ' + size + 'px ' + fontDef.css;
}
export function drawSceneBg(ctx, w, h, key, elapsedMs, totalMs, item){
  var sc = SCENES_BY_KEY[key];
  var cv = null;
  if(sc){
    var loops = item.sceneLoops || 1;
    var cycle = totalMs / loops;
    if(!(cycle > 0)) cycle = sc.cycleMs;
    var t = (elapsedMs / cycle) % 1;
    if(t < 0) t += 1;
    cv = SceneGL.render(key, t, w, h, item.sceneScale || 1);
  }
  if(cv){ ctx.drawImage(cv, 0, 0, w, h); return; }
  var g = ctx.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, '#141a2e'); g.addColorStop(1, '#0B0C10');
  ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
}
