/* render/pastaVideo.js — Vídeo da pasta: quadros e loop sem emenda.
   Código da v51 (index.html, commit ea122ef), separado em módulos na Etapa 1. */
import { drawCover } from './background.js';
import { seekVideo } from '../export/record.js';
import { makeCanvas } from './canvas.js';
import { pastaLoop, pastaTimes } from '../core/videoLoop.js';

/* Loop sem emenda (v49): os tempos ficam em core/videoLoop.ts. */
export function pastaMakeState(v1, v2, w, h, totalMs){
  var lp = pastaLoop(totalMs);
  var mix = makeCanvas(w, h);
  return { v1:v1, v2:v2, mix:mix, mctx:mix.getContext('2d'), L:lp.L, X:lp.X, w:w, h:h };
}
export async function pastaFrameAt(S, tMs){
  var D = S.v1.duration;
  if(!(D > 0)) return S.v1;
  var pt = pastaTimes(tMs, D, S);
  await seekVideo(S.v1, pt.t1);
  if(pt.t2 === null) return S.v1;
  var a = pt.a;
  await seekVideo(S.v2, pt.t2);
  var g = S.mctx;
  g.globalAlpha = 1;
  g.fillStyle = '#000'; g.fillRect(0, 0, S.w, S.h);
  drawCover(g, S.v2, S.w, S.h);
  g.globalAlpha = a;
  drawCover(g, S.v1, S.w, S.h);
  g.globalAlpha = 1;
  return S.mix;
}
export function loadPastaVideo(url, realtime){
  var v = document.createElement('video');
  v.muted = true; v.loop = true; v.playsInline = true; v.preload = 'auto';
  return new Promise(function(res, rej){
    v.oncanplay = function(){ v.oncanplay = null; res(v); };
    v.onerror = function(){ rej(new Error('Não foi possível carregar o vídeo de fundo da pasta (o Chrome não abriu o arquivo).')); };
    v.src = url; v.load();
  }).then(function(vv){ if(realtime){ try{ vv.play(); }catch(e){} } return vv; });
}
