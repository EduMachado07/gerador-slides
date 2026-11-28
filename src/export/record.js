/* export/record.js — Gravação do slide: H.264 direto (WebCodecs) ou modo compatível.
   Código da v51 (index.html, commit ea122ef), separado em módulos na Etapa 1.
   Etapa 1: o mp4-muxer 5.2.2 vem do npm (antes, embutido no index.html). */
import * as Mp4Muxer from 'mp4-muxer';
import { store } from '../core/store.js';
import { pastaFrameAt } from '../render/pastaVideo.js';
import { drawFrame } from '../render/drawFrame.js';
import { prepareSlide } from '../render/prepare.js';

/* ---------- Gravação DIRETA em MP4 (H.264) com WebCodecs: quadro a quadro, sem tempo real,
   sem travadas e sem baixar conversor. Se o navegador não suportar, cai no modo compatível. */
export var useDirectMp4 = true;
export function avcCodecCandidates(w, h){
  var mbs = Math.ceil(w/16) * Math.ceil(h/16);
  return mbs > 8192 ? ['avc1.640032', 'avc1.4d0032'] : ['avc1.640028', 'avc1.4d0028', 'avc1.640032'];
}
export async function pickAvcConfig(w, h, fps, bitrate){
  if(typeof VideoEncoder === 'undefined' || typeof VideoFrame === 'undefined' || typeof Mp4Muxer === 'undefined') return null;
  var cands = avcCodecCandidates(w, h);
  for(var i = 0; i < cands.length; i++){
    var cfg = { codec: cands[i], width: w, height: h, bitrate: bitrate, framerate: fps, avc: {format:'avc'}, latencyMode: 'quality', bitrateMode: 'variable' };
    try{
      var sup = await VideoEncoder.isConfigSupported(cfg);
      if(sup && sup.supported) return cfg;
    }catch(e){ /* tenta o próximo */ }
  }
  return null;
}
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
export async function renderSlideToMp4(item, opts, cfg, onProgress){
  var P = await prepareSlide(item, opts, false);
  var fps = opts.fps;
  var N = Math.max(1, Math.round(P.totalMs / 1000 * fps));
  var muxer = new Mp4Muxer.Muxer({ target: new Mp4Muxer.ArrayBufferTarget(), video: { codec:'avc', width: opts.width, height: opts.height }, fastStart: 'in-memory' });
  var encErr = null;
  var encoder = new VideoEncoder({
    output: function(chunk, meta){ try{ muxer.addVideoChunk(chunk, meta); }catch(e){ encErr = e; } },
    error: function(e){ encErr = e; }
  });
  encoder.configure(cfg);
  var lastYield = performance.now();
  try{
    for(var k = 0; k < N; k++){
      if(store.exportCancel) throw makeCancelError();
      if(encErr) throw encErr;
      var elapsed = k * 1000 / fps;
      var vMedia = P.videoEl;
      if(P.pasta){ vMedia = await pastaFrameAt(P.pasta, elapsed); }       /* v49: vídeo da pasta com loop sem emenda */
      else if(P.videoEl && P.videoEl.duration > 0){ await seekVideo(P.videoEl, (elapsed / 1000) % P.videoEl.duration); }
      drawFrame(P.ctx, opts.width, opts.height, item, P.layout, elapsed, vMedia, P.imgEl, P.lineStarts, P.textureCanvas, P.totalMs, P.speedMult);
      var frame = new VideoFrame(P.canvas, { timestamp: Math.round(k * 1e6 / fps), duration: Math.round(1e6 / fps) });
      encoder.encode(frame, { keyFrame: k % (fps * 2) === 0 });
      frame.close();
      while(encoder.encodeQueueSize > 6){ await new Promise(function(r){ setTimeout(r, 4); }); }
      if(performance.now() - lastYield > 40){      // v42: devolve o controle ao navegador a cada ~40 ms (PC lento não congela a tela)
        if(onProgress) onProgress(k / N);
        await new Promise(function(r){ setTimeout(r, 0); });
        lastYield = performance.now();
      }
    }
    await encoder.flush();
    if(encErr) throw encErr;
    muxer.finalize();
  } finally {
    try{ encoder.close(); }catch(e){}
    if(P.pasta){ [P.pasta.v1, P.pasta.v2].forEach(function(v){ try{ v.removeAttribute('src'); v.load(); }catch(e){} }); }      /* v49: solta os leitores de vídeo */
  }
  if(onProgress) onProgress(1);
  return new Blob([muxer.target.buffer], {type:'video/mp4'});
}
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
