/* render/ghost.js — Desenho da palavra-fantasma ao fundo.
   Código da v51 (index.html, commit ea122ef), separado em módulos na Etapa 1. */
import { boldFontDef } from '../core/fonts.js';
import { fontStringFor } from './background.js';

var ghostCache = {};
function getGhostCanvas(item, w, h){
  var word = String(item.ghostWord || '').trim().toUpperCase().slice(0, 24);
  if(!word) return null;
  var def = boldFontDef(item.boldFont);
  var key = [word, w, h, def.css, item.lightBg ? 1 : 0].join('|');
  if(ghostCache[key]) return ghostCache[key];
  var ks = Object.keys(ghostCache); if(ks.length > 6) delete ghostCache[ks[0]];
  var cv = document.createElement('canvas'); cv.width = w; cv.height = h;
  var g = cv.getContext('2d');
  g.textAlign = 'center'; g.textBaseline = 'middle';
  g.font = fontStringFor(def, 200);
  var mw = g.measureText(word).width || 1;
  var size = Math.min(200 * (w * 0.94) / mw, h * 0.70);
  g.font = fontStringFor(def, size);
  var blur = Math.max(6, Math.round(h * 0.022));
  var col = item.lightBg ? '#2a2a33' : '#ffffff';
  if('filter' in g){
    g.filter = 'blur(' + blur + 'px)';
    g.fillStyle = col;
    g.fillText(word, w / 2, h * 0.47);
    g.filter = 'none';
  } else {   // navegador sem ctx.filter: desfoque por sombra (texto fora da tela, sombra dentro)
    g.shadowColor = col; g.shadowBlur = blur * 2; g.shadowOffsetX = w * 2; g.fillStyle = col;
    g.fillText(word, w / 2 - w * 2, h * 0.47);
  }
  ghostCache[key] = cv;
  return cv;
}
export function drawGhostWord(ctx, w, h, item, elapsedMs, totalMs){
  var cv = getGhostCanvas(item, w, h);
  if(!cv) return;
  var cyc = item.loopMs || ((totalMs || 12000) / (item.sceneLoops || 1)) || 12000;
  var ph = ((elapsedMs / cyc) % 1) * Math.PI * 2;
  var sc = 1 + 0.012 * Math.sin(ph), dx = w * 0.006 * Math.sin(ph + 1.3);
  ctx.save();
  ctx.globalAlpha = item.lightBg ? 0.13 : 0.13;
  ctx.drawImage(cv, (w - w * sc) / 2 + dx, (h - h * sc) / 2, w * sc, h * sc);
  ctx.restore();
}
