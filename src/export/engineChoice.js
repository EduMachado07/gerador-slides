/* export/engineChoice.js — Onde a geração roda (Etapa 3, tarefas 1, 10 e 11).
   - 'worker': Web Worker com OffscreenCanvas; a tela não trava durante a geração.
   - 'principal': thread da interface (reserva), quando o navegador não tem OffscreenCanvas
     ou o worker não desenha a cena (WebGL2).
   - 'sem-webcodecs': o navegador não grava vídeo; o app mostra SEM_WEBCODECS_MSG. */
export var SEM_WEBCODECS_MSG = 'Este navegador não grava os vídeos. Use o Chrome ou o Edge atualizado.';

export function engineFeatures(g){
  g = g || globalThis;
  var C = g.HTMLCanvasElement;
  return {
    videoEncoder: typeof g.VideoEncoder !== 'undefined',
    worker: typeof g.Worker !== 'undefined',
    offscreenCanvas: typeof g.OffscreenCanvas !== 'undefined',
    transferControl: !!(C && C.prototype && typeof C.prototype.transferControlToOffscreen === 'function'),
  };
}

/* probe: resposta do worker ({ ok: canvas 2D, webgl2: cenas }) ou null (o worker não abriu ou não respondeu).
   needsWebgl: a geração tem slide com cena animada. */
export function chooseEngine(f, probe, needsWebgl){
  if(!f.videoEncoder) return 'sem-webcodecs';
  if(!f.worker || !f.offscreenCanvas || !f.transferControl) return 'principal';
  if(!probe || !probe.ok) return 'principal';
  if(needsWebgl && !probe.webgl2) return 'principal';
  return 'worker';
}
