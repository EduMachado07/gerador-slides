/* export/renderSlide.js — Gravação de 1 slide em MP4 H.264 com Mediabunny (Etapa 3, tarefa 2).
   Mesmo desenho da v51 (renderSlideToMp4): quadro a quadro, sem tempo real, quadro-chave a cada 2 s.
   O mesmo código roda no Web Worker (OffscreenCanvas) e, como reserva, na thread principal (<canvas>).

   job: { item, opts, enc, media, canvas?, writable? }
     - opts: { width, height, fps, durationSec, speedMult, lineSeq, linePauseMs } (como o jobOpts da v51)
     - enc: { codec, bitrate, hardwareAcceleration } (export/avc.js)
     - media: { image?: Blob, video?: Blob } — imagem ou vídeo de fundo do slide
     - canvas: canvas onde o quadro é desenhado (o da prévia na tela); sem ele, um canvas novo
     - file: FileSystemFileHandle do arquivo na pasta "Slides prontos" (gravação em fluxo, tarefa 4); sem ele, o MP4 fica na memória
   ctl: { isCancelled(), onProgress(frac), fontBase, cancelSignal? }
     - cancelSignal: Promise que resolve no "Cancelar". O encoder pode segurar o quadro por mais de 200 ms
       (no começo do slide); a espera termina antes, e o "Cancelar" responde em menos de 300 ms. */
import { BufferTarget, CanvasSource, Mp4OutputFormat, Output, StreamTarget } from 'mediabunny';
import { boldFontDef, scriptFontDef } from '../core/fonts.js';
import { hashStr } from '../core/layout.js';
import { makeCanvas } from '../render/canvas.js';
import { drawTexture, fontStringFor } from '../render/background.js';
import { makeDitherCanvas } from '../render/colorflow.js';
import { drawFrame } from '../render/drawFrame.js';
import { ensureFontsForItems } from '../render/fontLoader.js';
import { SceneGL } from '../render/sceneGL.js';
import { computeSlidePlan } from '../render/slidePlan.js';
import { openBgVideo } from './bgVideo.js';

export function makeCancelError(){ var e = new Error('Geração cancelada'); e.cancelled = true; return e; }
function fsError(e){ if(e && typeof e === 'object') e.fsWrite = true; return e; }

/* Escrita em fluxo no arquivo da pasta. O Chrome grava num arquivo temporário e só troca o arquivo no close():
   se o slide falha ou é cancelado, abort() descarta tudo e o arquivo antigo fica como estava (como na v51). */
async function openFileStream(file){
  var fsw;
  try{ fsw = await file.createWritable(); }catch(e){ throw fsError(e); }
  var writable = new WritableStream({
    write: function(c){ return fsw.write({ type: 'write', position: c.position, data: c.data }).catch(function(e){ throw fsError(e); }); },
  });
  return {
    writable: writable,
    commit: async function(){ try{ await fsw.close(); }catch(e){ throw fsError(e); } },
    discard: async function(){ try{ await fsw.abort(); }catch(e){} },
  };
}
function pause(){ return new Promise(function(r){ setTimeout(r, 0); }); }

async function loadImage(blob){
  try{ return await createImageBitmap(blob); }
  catch(e){ throw new Error('Não foi possível carregar a imagem de fundo.'); }
}

export async function renderSlide(job, ctl){
  var item = job.item, opts = job.opts, W = opts.width, H = opts.height, fps = opts.fps;
  var bg = item.bg || null, media = job.media || {};
  await ensureFontsForItems([item], ctl.fontBase);

  var canvas = job.canvas || makeCanvas(W, H);
  if(canvas.width !== W) canvas.width = W;
  if(canvas.height !== H) canvas.height = H;
  var ctx = canvas.getContext('2d');

  var imgEl = null;
  if(bg && bg.type === 'image' && bg.value) imgEl = await loadImage(media.image);
  var logoImg = (item.logo && media.logo) ? await loadImage(media.logo).catch(function(){ return null; }) : null;      /* Etapa 4: logo do modelo (D-055) */
  if(bg && bg.type === 'pasta' && !bg.value) throw new Error('Esta música usa "Vídeos da pasta" como fundo, mas nenhum vídeo foi escolhido. Escolha um em Editar música → Fundo.');

  function measureAt(text, style, size){
    var fontDef = style==='script' ? scriptFontDef(item.scriptFont) : boldFontDef(item.boldFont);
    ctx.font = fontStringFor(fontDef, size);
    return ctx.measureText(text).width;
  }
  var plan = computeSlidePlan(item, opts, measureAt);
  var N = Math.max(1, Math.round(plan.totalMs / 1000 * fps));
  if(bg && bg.type === 'scene'){ SceneGL.render(bg.value, 0, W, H, item.sceneScale || 1); }

  var textureCanvas = null;
  if(bg && bg.type === 'texture'){
    textureCanvas = makeCanvas(W, H);
    drawTexture(textureCanvas.getContext('2d'), W, H, bg.value || 'paper', hashStr(item.slideId));
  } else if(bg && bg.type === 'colorflow'){
    textureCanvas = makeDitherCanvas(W, H, hashStr(item.slideId));
  }

  var video = null;
  if(bg && (bg.type === 'video' || bg.type === 'pasta') && bg.value){
    video = await openBgVideo(media.video, bg.type, N, fps, plan.totalMs, W, H);
  }

  var enc = job.enc;
  var stream = null;
  if(job.file){
    try{ stream = await openFileStream(job.file); }
    catch(e){ if(video) await video.close(); throw e; }
  }
  var target = stream ? new StreamTarget(stream.writable, { chunked: true, chunkSize: 4 * 1024 * 1024 }) : new BufferTarget();
  /* Fast Start: o índice (moov) fica no começo do arquivo, como no MP4 da v51. Na pasta, o espaço é reservado (N quadros). */
  var output = new Output({ format: new Mp4OutputFormat({ fastStart: stream ? 'reserve' : 'in-memory' }), target: target });
  var source = new CanvasSource(canvas, {
    codec: 'avc', fullCodecString: enc.codec, bitrate: enc.bitrate, bitrateMode: 'variable', latencyMode: 'quality',
    keyFrameInterval: 2, hardwareAcceleration: enc.hardwareAcceleration || 'no-preference',
  });
  output.addVideoTrack(source, { frameRate: fps, maximumPacketCount: N });
  var lastYield = performance.now();
  try{
    await output.start();
    for(var k = 0; k < N; k++){
      if(ctl.isCancelled()) throw makeCancelError();
      var elapsed = k * 1000 / fps;
      if(video) await video.advance();
      drawFrame(ctx, W, H, item, plan.layout, elapsed, video ? video.media() : null, imgEl, plan.lineStarts, textureCanvas, plan.totalMs, plan.speedMult, logoImg);
      var added = source.add(k / fps, 1 / fps);
      if(ctl.cancelSignal){
        added.catch(function(){});
        await Promise.race([added, ctl.cancelSignal]);
        if(ctl.isCancelled()) throw makeCancelError();
      } else await added;
      if(performance.now() - lastYield > 25){      // v42: devolve o controle (era ~40 ms; Etapa 3: 25 ms, para o "Cancelar" responder em menos de 300 ms)
        if(ctl.onProgress) ctl.onProgress(k / N);
        await pause();
        lastYield = performance.now();
      }
    }
    if(ctl.isCancelled()) throw makeCancelError();
    await output.finalize();
    if(stream) await stream.commit();
  }catch(err){
    try{ await output.cancel(); }catch(e){}
    if(stream) await stream.discard();
    throw err;
  }finally{
    if(video) await video.close();
    if(imgEl && imgEl.close) imgEl.close();
    if(logoImg && logoImg.close) logoImg.close();
  }
  if(ctl.onProgress) ctl.onProgress(1);
  return { frames: N, buffer: stream ? null : target.buffer };
}
