/* render/colorflow.js — Fundo "Fluxo de cor".
   Código da v51 (index.html, commit ea122ef), separado em módulos na Etapa 1. */
import { seededRandom } from '../core/layout.js';
import { makeCanvas } from './canvas.js';

/* =========================================================================
   COLOR FLOW BACKGROUND — subtle animated color-mix, no external dependency.
   Groups of N consecutive slides (within a song) share a moody hue palette;
   the first slide of a new group blends in from the previous palette.
   ========================================================================= */
var COLORFLOW_HUES = [220, 270, 185, 35, 350, 150, 245, 330];
export function paletteForGroup(groupIndex){
  var n = COLORFLOW_HUES.length;
  var idx = ((groupIndex % n) + n) % n;
  var baseHue = COLORFLOW_HUES[idx];
  var hue2 = (baseHue + 28) % 360;
  return { a:{h:baseHue,s:42,l:13}, b:{h:hue2,s:34,l:19} };
}
function lerpHue(h1,h2,t){ var d = ((h2-h1+540)%360)-180; return (h1+d*t+360)%360; }
function lerpHSL(c1,c2,t){ return { h:lerpHue(c1.h,c2.h,t), s:c1.s+(c2.s-c1.s)*t, l:c1.l+(c2.l-c1.l)*t }; }
export function hslCss(c, alpha){
  if(alpha != null) return 'hsla('+Math.round(c.h)+','+Math.round(c.s)+'%,'+Math.round(c.l)+'%,'+alpha+')';
  return 'hsl('+Math.round(c.h)+','+Math.round(c.s)+'%,'+Math.round(c.l)+'%)';
}
function resolveColorFlowPalette(groupIndex, isFirstOfGroup, elapsedMs, transitionMs){
  transitionMs = transitionMs || 1200;
  var pal = paletteForGroup(groupIndex);
  if(!isFirstOfGroup) return pal;
  var prevPal = paletteForGroup(groupIndex-1);
  var t = Math.max(0, Math.min(1, elapsedMs/transitionMs));
  return { a: lerpHSL(prevPal.a, pal.a, t), b: lerpHSL(prevPal.b, pal.b, t) };
}
export function makeDitherCanvas(w,h,seed){
  var c = makeCanvas(w, h);
  var ctx = c.getContext('2d');
  var img = ctx.createImageData(w,h);
  for(var i=0;i<w*h;i++){
    var n = seededRandom(seed + i*7.13);
    var v = Math.floor(n*255);
    img.data[i*4]=v; img.data[i*4+1]=v; img.data[i*4+2]=v; img.data[i*4+3]=28;
  }
  ctx.putImageData(img,0,0);
  return c;
}
export function drawColorFlowBackground(ctx, w, h, groupIndex, isFirstOfGroup, elapsedMs, totalMs, ditherCanvas, loopMs){
  var pal = resolveColorFlowPalette(groupIndex, isFirstOfGroup, loopMs ? 1e9 : elapsedMs, 1200);
  var driftT = elapsedMs / (loopMs || totalMs || 6000);
  var fA = loopMs ? 1 : 0.15, fX = loopMs ? 1 : 0.1, fY = loopMs ? 1 : 0.08;
  var angle = Math.sin(driftT*Math.PI*2*fA)*0.3 + 0.5;
  var x0 = w*(0.2+0.6*angle), y0 = 0;
  var x1 = w*(0.8-0.6*angle), y1 = h;
  var grad = ctx.createLinearGradient(x0,y0,x1,y1);
  grad.addColorStop(0, hslCss(pal.a));
  grad.addColorStop(0.5, hslCss(lerpHSL(pal.a, pal.b, 0.5)));
  grad.addColorStop(1, hslCss(pal.b));
  ctx.fillStyle = grad; ctx.fillRect(0,0,w,h);

  var glowX = w*(0.3 + 0.4*Math.sin(driftT*Math.PI*2*fX));
  var glowY = h*(0.35 + 0.3*Math.cos(driftT*Math.PI*2*fY));
  var glowR = h*0.9;
  var glow = ctx.createRadialGradient(glowX,glowY,0, glowX,glowY,glowR);
  glow.addColorStop(0, hslCss(pal.b, 0.28));
  glow.addColorStop(0.6, hslCss(pal.b, 0.08));
  glow.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = glow; ctx.fillRect(0,0,w,h);

  if(ditherCanvas){
    ctx.globalCompositeOperation = 'overlay';
    ctx.globalAlpha = 1;
    ctx.drawImage(ditherCanvas, 0, 0);
    ctx.globalCompositeOperation = 'source-over';
  }
}
