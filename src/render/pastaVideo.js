/* render/pastaVideo.js — Vídeo da pasta: quadros e loop sem emenda.
   Código da v51 (index.html, commit ea122ef), separado em módulos na Etapa 1. */
import { drawCover } from './background.js';
import { seekVideo } from '../export/record.js';

/* ---- loop sem emenda: nos primeiros X s do slide, dissolve com o trecho que viria DEPOIS do fim (V(L+t)) ----
   saída(t) = a·V(t) + (1−a)·V(L+t), a = smoothstep(t/X) para t<X; no fim (t→L) o quadro é V(L) = o primeiro quadro (a=0). */
export function pastaMakeState(v1, v2, w, h, totalMs){
  var L = Math.max(1, totalMs / 1000);
  var mix = document.createElement('canvas'); mix.width = w; mix.height = h;
  return { v1:v1, v2:v2, mix:mix, mctx:mix.getContext('2d'), L:L, X:Math.min(2, L / 4), w:w, h:h };
}
export async function pastaFrameAt(S, tMs){
  var D = S.v1.duration;
  if(!(D > 0)) return S.v1;
  var t = tMs / 1000;
  await seekVideo(S.v1, t % D);
  if(t >= S.X) return S.v1;
  var u = t / S.X, a = u * u * (3 - 2 * u);
  await seekVideo(S.v2, (S.L + t) % D);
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
