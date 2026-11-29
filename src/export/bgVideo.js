/* export/bgVideo.js — Leitura do vídeo de fundo com Mediabunny + VideoDecoder, em sequência (Etapa 3, tarefa 3).
   Na v51, cada quadro do MP4 pedia um `seek` no <video> (lento: o navegador decodifica de novo a partir do quadro-chave).
   Agora o decodificador anda junto com a gravação: os tempos de cada quadro vão numa lista, em ordem.
   Os tempos e a dissolução do loop sem emenda (v49) são os mesmos da v51 (core/videoLoop.ts). */
import { ALL_FORMATS, BlobSource, Input, VideoSampleSink } from 'mediabunny';
import { frameTimesMs, pastaLoop, pastaTimes, videoTime } from '../core/videoLoop.js';
import { makeCanvas } from '../render/canvas.js';
import { drawCover } from '../render/background.js';

var MSG = {
  video: 'Não foi possível carregar o vídeo de fundo.',
  pasta: 'Não foi possível carregar o vídeo de fundo da pasta (o Chrome não abriu o arquivo).',
};

/* kind: 'video' (vídeo enviado) ou 'pasta' (vídeo da pasta dos fundos). n quadros a fps; totalMs: duração do slide.
   Uso, a cada quadro k (em ordem): await bg.advance(); depois, sem await no meio, drawFrame(..., bg.media(), ...). */
export async function openBgVideo(blob, kind, n, fps, totalMs, w, h){
  var input, track;
  try{
    input = new Input({ source: new BlobSource(blob), formats: ALL_FORMATS });
    track = await input.getPrimaryVideoTrack();
    if(!track || !(await track.canDecode())) throw new Error('codec');
  }catch(e){ try{ input && input.dispose(); }catch(_){} throw new Error(MSG[kind] || MSG.video); }
  var start = await track.getFirstTimestamp();
  var D = (await track.computeDuration()) - start;
  var times = frameTimesMs(n, fps);
  var loop = pastaLoop(totalMs);
  var plan = times.map(function(t){
    if(kind === 'pasta') return pastaTimes(t, D, loop);
    return { t1: videoTime(t, D), t2: null, a: 1 };
  });
  var it1 = new VideoSampleSink(track).samplesAtTimestamps(plan.map(function(p){ return start + p.t1; }));
  var t2s = plan.filter(function(p){ return p.t2 !== null; }).map(function(p){ return start + p.t2; });
  var it2 = t2s.length ? new VideoSampleSink(track).samplesAtTimestamps(t2s) : null;
  var mix = null, mctx = null;
  if(it2){ mix = makeCanvas(w, h); mctx = mix.getContext('2d'); }
  var k = -1, s1 = null, s2 = null;
  async function next(it, cur){
    var r = await it.next();
    if(cur) cur.close();
    return r.done ? null : r.value;
  }
  return {
    duration: D,
    async advance(){
      k++;
      s1 = await next(it1, s1);
      if(plan[k] && plan[k].t2 !== null) s2 = await next(it2, s2);
      else if(s2){ s2.close(); s2 = null; }
    },
    /* Mídia do quadro atual para o drawFrame. Use logo: o VideoFrame interno fecha no próximo microtask. */
    media(){
      if(!s1) return null;
      var p = plan[k];
      if(!s2 || !p || p.t2 === null) return s1.toCanvasImageSource();
      mctx.globalAlpha = 1;
      mctx.fillStyle = '#000'; mctx.fillRect(0, 0, w, h);
      drawCover(mctx, s2.toCanvasImageSource(), w, h);
      mctx.globalAlpha = p.a;
      drawCover(mctx, s1.toCanvasImageSource(), w, h);
      mctx.globalAlpha = 1;
      return mix;
    },
    async close(){
      if(s1) s1.close(); if(s2) s2.close(); s1 = s2 = null;
      try{ await it1.return(); }catch(e){}
      if(it2){ try{ await it2.return(); }catch(e){} }
      try{ input.dispose(); }catch(e){}
    },
  };
}
