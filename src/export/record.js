/* export/record.js — Gravação do slide: H.264 direto (WebCodecs) ou modo compatível.
   Código da v51 (index.html, commit ea122ef), separado em módulos na Etapa 1.
   Etapa 3: o mp4-muxer saiu; o MP4 direto é gravado pelo Mediabunny (export/renderSlide.js). */
import { store } from '../core/store.js';
import { drawFrame } from '../render/drawFrame.js';
import { prepareSlide } from '../render/prepare.js';

/* ---------- Gravação DIRETA em MP4 (H.264) com WebCodecs: quadro a quadro, sem tempo real,
   sem travadas e sem baixar conversor. Se o navegador não suportar, cai no modo compatível. */
export var useDirectMp4 = true;
export { avcCodecCandidates, pickAvcConfig } from './avc.js';     /* Etapa 3: a escolha do encoder fica em avc.js */
export function seekVideo(v, t){
  return new Promise(function(res){
    var done = false;
    function fin(){ if(done) return; done = true; v.removeEventListener('seeked', fin); res(); }
    v.addEventListener('seeked', fin);
    try{ v.currentTime = t; }catch(e){ fin(); return; }
    setTimeout(fin, 700);
  });
}
store.exportCancel = false;
function makeCancelError(){ var e = new Error('Geração cancelada'); e.cancelled = true; return e; }
/* Etapa 3: a gravação direta (renderSlideToMp4, mp4-muxer) saiu. O MP4 é gravado pelo Mediabunny em export/renderSlide.js. */
export function renderSlideToWebM(item, opts){
  return new Promise(function(resolve, reject){
    (async function(){
      var P = await prepareSlide(item, opts, true);
      var canvas = P.canvas, ctx = P.ctx, videoEl = P.videoEl, imgEl = P.imgEl, layout = P.layout,
          speedMult = P.speedMult, effStagger = P.lineStarts, totalMs = P.totalMs, textureCanvas = P.textureCanvas;

      var stream = canvas.captureStream(opts.fps);
      var mimeCandidates = ['video/webm;codecs=vp9','video/webm;codecs=vp8','video/webm'];
      var mimeType = mimeCandidates.filter(function(m){ return window.MediaRecorder && MediaRecorder.isTypeSupported(m); })[0] || 'video/webm';
      var bitrate = opts.width >= 1920 ? 8000000 : 5000000;
      var recorder = new MediaRecorder(stream, {mimeType: mimeType, videoBitsPerSecond: bitrate});
      var chunks = [];
      recorder.ondataavailable = function(e){ if(e.data && e.data.size > 0) chunks.push(e.data); };
      var stopped = new Promise(function(res){ recorder.onstop = res; });
      recorder.start(200);

      await new Promise(function(res){
        var start = performance.now();
        function frame(){
          var elapsed = performance.now() - start;
          if(store.exportCancel){ res(); return; }
          drawFrame(ctx, opts.width, opts.height, item, layout, elapsed, videoEl, imgEl, effStagger, textureCanvas, totalMs, speedMult);
          if(elapsed < totalMs){ requestAnimationFrame(frame); }
          else { res(); }
        }
        requestAnimationFrame(frame);
      });
      recorder.stop();
      await stopped;
      if(videoEl){ videoEl.pause(); }
      if(store.exportCancel) throw makeCancelError();
      resolve(new Blob(chunks, {type:'video/webm'}));
    })().catch(reject);
  });
}
