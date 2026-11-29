/* export/cutWorker.js — Web Worker do corte de vídeo (Etapa 5, função 9.1, D-063). A tela não trava durante o corte.
   Mensagens recebidas:
     { type:'cut', id, file, seg }  → 'progress' { frac } … 'done' { buffer } | 'error' { message, cancelled }
     { type:'cancel', id }          → o corte para */
import { cutPart } from './cutVideo.js';

var running = {}, cancelled = {};
function post(msg, transfer){ self.postMessage(msg, transfer || []); }

async function cut(m){
  var id = m.id;
  try{
    var buffer = await cutPart(m.file, m.seg, {
      onProgress: function(f){ post({ type: 'progress', id: id, frac: f }); },
      onConversion: function(c){ running[id] = c; if(cancelled[id]) c.cancel(); },
    });
    post({ type: 'done', id: id, buffer: buffer }, [buffer]);
  }catch(err){
    post({ type: 'error', id: id, message: (err && err.message) ? err.message : String(err), cancelled: !!(err && err.cancelled) || !!cancelled[id] });
  }finally{
    delete running[id]; delete cancelled[id];
  }
}

self.onmessage = function(e){
  var m = e.data || {};
  if(m.type === 'cut') cut(m);
  else if(m.type === 'cancel'){ cancelled[m.id] = true; if(running[m.id]) running[m.id].cancel(); }
};
