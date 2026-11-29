/* export/cutVideo.js — Corte de um MP4 externo (Canva) com o Mediabunny (Etapa 5, função 9.1, D-063).
   Roda no Web Worker do corte (cutWorker.js) ou, como reserva, na thread principal.
   - probeCutSource: duração, quadros por segundo, resolução e o tempo exato de cada quadro.
   - cutPart: 1 parte. O Conversion do Mediabunny copia os pacotes sem recodificar quando a parte começa num quadro-chave
     e recodifica quando o corte exige. O MP4 sai em H.264, sem áudio (como os MP4 do app), com o índice no começo. */
import { ALL_FORMATS, BlobSource, BufferTarget, Conversion, EncodedPacketSink, Input, Mp4OutputFormat, Output, QUALITY_HIGH } from 'mediabunny';

export var CUT_OPEN_ERROR = 'Não consegui abrir este vídeo. Use um arquivo MP4, como o vídeo baixado do Canva.';
export function makeCutCancelError(){ var e = new Error('Corte cancelado'); e.cancelled = true; return e; }

/** Lê os dados do vídeo. Erro com CUT_OPEN_ERROR se o arquivo não é um vídeo que o Chrome decodifica. */
export async function probeCutSource(blob){
  var input = null;
  try{
    input = new Input({ source: new BlobSource(blob), formats: ALL_FORMATS });
    var track = await input.getPrimaryVideoTrack();
    if(!track || !(await track.canDecode())) throw new Error('codec');
    var times = [];
    for await (var p of new EncodedPacketSink(track).packets(undefined, undefined, { metadataOnly: true })) times.push(p.timestamp);
    if(!times.length) throw new Error('vazio');
    times.sort(function(a, b){ return a - b; });
    var endTime = await track.computeDuration();
    var first = times[0];
    var fps = times.length > 1 ? (times.length - 1) / (times[times.length - 1] - first) : 30;
    return {
      duration: endTime - first, fps: fps, width: track.displayWidth, height: track.displayHeight,
      codec: track.codec, frameTimes: times, endTime: endTime,
    };
  }catch(e){
    throw new Error(CUT_OPEN_ERROR);
  }finally{
    try{ if(input) input.dispose(); }catch(e){}
  }
}

/* seg: { trimStart, trimEnd } em segundos do arquivo (core/cutPlan.ts, alignToFrames).
   ctl: { onProgress(frac), onConversion(conv) } — onConversion recebe o Conversion para o "Cancelar".
   Devolve o ArrayBuffer do MP4. */
export async function cutPart(blob, seg, ctl){
  ctl = ctl || {};
  var input = new Input({ source: new BlobSource(blob), formats: ALL_FORMATS });
  var output = new Output({ format: new Mp4OutputFormat({ fastStart: 'in-memory' }), target: new BufferTarget() });
  try{
    var conv = await Conversion.init({
      input: input, output: output, showWarnings: false,
      trim: { start: seg.trimStart, end: seg.trimEnd },
      video: { codec: 'avc', quality: QUALITY_HIGH },
      audio: { discard: true },
    });
    var videoOut = !conv.discardedTracks.some(function(d){ return d.track.type === 'video'; });
    if(!conv.isValid || !videoOut) throw new Error('Este navegador não consegue gravar este vídeo em H.264. Use o Chrome ou o Edge atualizado.');
    if(ctl.onConversion) ctl.onConversion(conv);
    if(ctl.onProgress) conv.onProgress = function(f){ ctl.onProgress(f); };
    try{ await conv.execute(); }
    catch(e){ if(e && e.name === 'ConversionCanceledError') throw makeCutCancelError(); throw e; }
    return output.target.buffer;
  }finally{
    try{ input.dispose(); }catch(e){}
  }
}
