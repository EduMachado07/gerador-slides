/* export/compat.js — JSZip sob demanda (unpkg), para o "⭳ Baixar tudo (.zip)".
   Código da v51 (index.html, commit ea122ef), separado em módulos na Etapa 1.
   Etapa 3: o modo compatível (MediaRecorder + ffmpeg.wasm) saiu (decisão D-012). O app exige WebCodecs (Chrome ou Edge). */

function loadScriptOnce(src){
  return new Promise(function(resolve, reject){
    if(document.querySelector('script[data-src="'+src+'"]')){ resolve(); return; }
    var s = document.createElement('script');
    s.src = src; s.dataset.src = src;
    s.onload = function(){ resolve(); };
    s.onerror = function(){ reject(new Error('Falha ao carregar biblioteca de conversão (verifique sua conexão).')); };
    document.head.appendChild(s);
  });
}
/* =========================================================================
   JSZIP (lazy-loaded) — bundle all clips of a batch into one download
   ========================================================================= */
export function ensureJSZipLoaded(){
  if(window.JSZip) return Promise.resolve(window.JSZip);
  return loadScriptOnce('https://unpkg.com/jszip@3.10.1/dist/jszip.min.js').then(function(){ return window.JSZip; });
}
