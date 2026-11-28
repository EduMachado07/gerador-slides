/* export/genEvents.js — Avisos da geração para a interface (Etapa 4, D-054).
   A geração, a fila e a pasta "Slides prontos" não mexem mais na tela: mandam avisos por aqui.
   A interface da v51 (src/ui/) e a interface nova (src/app/) escutam os mesmos avisos.

   Tipos de aviso (type → data):
   - 'busy'      { busy, cancel }      geração em andamento; botão Cancelar visível
   - 'cancelling'                      o usuário tocou em Cancelar
   - 'progress'  { current, total, label }
   - 'status'    { text }              texto final da geração (cancelada, sem WebCodecs...)
   - 'results'                         a lista de vídeos prontos mudou (export/results.js)
   - 'folder'                          a pasta "Slides prontos" mudou (export/folder.js)
   - 'stale'                           a lista de vídeos antigos na pasta mudou
   - 'queue'                           a fila de músicas mudou (export/queue.js)
   - 'queueNow'  { text }              linha de estado da fila
   - 'slideDone' { job, entry }        1 vídeo pronto
   - 'cuesChanged'                     as marcas "gerado"/"alterado" precisam ser recalculadas */
var listeners = [];
export function onGen(fn){
  listeners.push(fn);
  return function(){ listeners = listeners.filter(function(f){ return f !== fn; }); };
}
export function emitGen(type, data){
  listeners.slice().forEach(function(fn){ try{ fn(type, data || {}); }catch(e){ console.warn('genEvents:', e); } });
}

/* Canvas da prévia durante a geração ("Aparece aqui durante a geração" na v51). A interface registra quem cria o canvas. */
var previewHost = null;
export function setGenPreviewHost(fn){ previewHost = fn; }
export function genPreviewCanvas(opts){
  if(previewHost){ var c = previewHost(opts); if(c) return c; }
  var canvas = document.createElement('canvas');
  canvas.width = opts.width; canvas.height = opts.height;
  return canvas;
}
