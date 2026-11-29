/* export/genWorker.js — Web Worker da geração (Etapa 3, tarefa 1).
   Desenha os quadros (drawFrame e cenas WebGL2 num OffscreenCanvas) e grava o MP4 (Mediabunny) fora da thread da interface.
   Mensagens recebidas:
     { type:'probe' }                                → { type:'probe', ok, webgl2 }
     { type:'bench', id, keys, w, h, scale }         → { type:'bench', id, broken, slowest }   (mesma medida da v51)
     { type:'job', id, item, opts, enc, media, canvas, file?, fontBase } → 'progress' { frac } … 'done' { buffer, frames } | 'error' { message, cancelled, fsWrite }
       file: FileSystemFileHandle na pasta "Slides prontos" (gravação em fluxo); sem ele, o MP4 volta em `buffer`
     { type:'cancel', id }                           → o job para no próximo quadro */
import { renderSlide } from './renderSlide.js';
import { SceneGL } from '../render/sceneGL.js';

var cancelled = {}, onCancel = {};
function post(msg, transfer){ self.postMessage(msg, transfer || []); }

function probe(){
  var ok = false, webgl2 = false;
  try{ ok = !!new OffscreenCanvas(8, 8).getContext('2d'); }catch(e){}
  try{ webgl2 = SceneGL.available(); }catch(e){}
  post({ type: 'probe', ok: ok, webgl2: webgl2 });
}

function bench(m){
  var broken = !SceneGL.available(), slowest = 0;
  if(!broken){
    m.keys.forEach(function(k){
      var ms = SceneGL.bench(k, m.w, m.h, m.scale);
      if(ms < 0) broken = true; else slowest = Math.max(slowest, ms);
    });
  }
  post({ type: 'bench', id: m.id, broken: broken, slowest: slowest });
}

async function job(m){
  var id = m.id;
  var cancelSignal = new Promise(function(res){ onCancel[id] = res; });
  if(cancelled[id]) onCancel[id]();
  try{
    var r = await renderSlide(
      { item: m.item, opts: m.opts, enc: m.enc, media: m.media, canvas: m.canvas, file: m.file || null },
      { isCancelled: function(){ return !!cancelled[id]; }, onProgress: function(f){ post({ type: 'progress', id: id, frac: f }); }, fontBase: m.fontBase, cancelSignal: cancelSignal });
    post({ type: 'done', id: id, frames: r.frames, buffer: r.buffer }, r.buffer ? [r.buffer] : []);
  }catch(err){
    post({ type: 'error', id: id, message: (err && err.message) ? err.message : String(err), cancelled: !!(err && err.cancelled), fsWrite: !!(err && err.fsWrite) });
  }finally{
    delete cancelled[id]; delete onCancel[id];
  }
}

self.onmessage = function(e){
  var m = e.data || {};
  if(m.type === 'probe') probe();
  else if(m.type === 'bench') bench(m);
  else if(m.type === 'cancel'){ cancelled[m.id] = true; if(onCancel[m.id]) onCancel[m.id](); }
  else if(m.type === 'job') job(m);
};
