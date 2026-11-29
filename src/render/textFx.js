/* render/textFx.js — Efeitos da letra: contorno, neon, dourado, relevo, vazado.
   Código da v51 (index.html, commit ea122ef), separado em módulos na Etapa 1. */

/* v48 — desenha um texto com o efeito escolhido (item.fx). Sem efeito = fillText normal, como sempre foi. */
function fxRgb(c){ var m = /^#?([0-9a-f]{6})$/i.exec(String(c || '')); if(!m) return [255, 255, 255]; var n = parseInt(m[1], 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; }
function fxMix(c, k){ return 'rgb(' + fxRgb(c).map(function(v){ return Math.round(v + (255 - v) * k); }).join(',') + ')'; }
function fxDark(c, k){ return 'rgb(' + fxRgb(c).map(function(v){ return Math.round(v * (1 - k)); }).join(',') + ')'; }
export function fxText(ctx, txt, x, y, fs, item, h){
  var fx = item && item.fx;
  if(!fx || fx === 'nenhum'){ ctx.fillText(txt, x, y); return; }
  var col = item.textColor || '#ffffff', light = !!item.lightBg;
  if(light && fx === 'neon') fx = 'contorno';                                   /* brilho não aparece em fundo claro */
  ctx.save();
  ctx.lineJoin = 'round'; ctx.miterLimit = 2;
  if(fx === 'contorno'){
    ctx.lineWidth = Math.max(3, fs * 0.13);
    ctx.strokeStyle = light ? 'rgba(255,255,255,0.88)' : 'rgba(0,0,0,0.82)';
    ctx.shadowColor = light ? 'rgba(255,255,255,0.6)' : 'rgba(0,0,0,0.6)'; ctx.shadowBlur = Math.round(h * 0.012);
    ctx.strokeText(txt, x, y);
    ctx.shadowBlur = 0; ctx.fillText(txt, x, y);
  } else if(fx === 'neon'){
    ctx.fillStyle = col; ctx.shadowColor = col;
    ctx.shadowBlur = Math.round(h * 0.05); ctx.fillText(txt, x, y);
    ctx.shadowBlur = Math.round(h * 0.022); ctx.fillText(txt, x, y);
    ctx.shadowBlur = Math.round(h * 0.006); ctx.fillStyle = fxMix(col, 0.7); ctx.fillText(txt, x, y);
  } else if(fx === 'dourado'){
    var g = ctx.createLinearGradient(0, y - fs * 0.55, 0, y + fs * 0.55);
    g.addColorStop(0, '#fff4c2'); g.addColorStop(0.42, '#f3c34a'); g.addColorStop(0.58, '#b87a1c'); g.addColorStop(1, '#ffe39a');
    ctx.lineWidth = Math.max(2, fs * 0.05); ctx.strokeStyle = 'rgba(70,40,5,0.9)';
    ctx.shadowColor = 'rgba(0,0,0,0.6)'; ctx.shadowBlur = Math.round(h * 0.012); ctx.shadowOffsetY = Math.round(h * 0.004);
    ctx.strokeText(txt, x, y);
    ctx.shadowBlur = 0; ctx.shadowOffsetY = 0; ctx.fillStyle = g; ctx.fillText(txt, x, y);
  } else if(fx === 'relevo'){
    var d = Math.max(1, fs * 0.012), nL = 8, dk = fxDark(col, 0.62);
    ctx.fillStyle = dk;
    for(var iL = nL; iL >= 1; iL--){
      if(iL === nL){ ctx.shadowColor = 'rgba(0,0,0,0.55)'; ctx.shadowBlur = Math.round(h * 0.02); } else { ctx.shadowBlur = 0; }
      ctx.fillText(txt, x + iL * d, y + iL * d);
    }
    ctx.shadowBlur = 0; ctx.fillStyle = col; ctx.fillText(txt, x, y);
  } else if(fx === 'vazado'){
    ctx.lineWidth = Math.max(2, fs * 0.045); ctx.strokeStyle = col;
    ctx.shadowColor = col; ctx.shadowBlur = Math.round(h * 0.008);
    ctx.strokeText(txt, x, y);
    ctx.shadowBlur = 0; ctx.globalAlpha = ctx.globalAlpha * 0.1; ctx.fillStyle = col; ctx.fillText(txt, x, y);
  } else { ctx.fillText(txt, x, y); }
  ctx.restore();
}
