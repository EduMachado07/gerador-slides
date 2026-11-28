/* export/compat.js — ffmpeg.wasm e JSZip sob demanda (unpkg).
   Código da v51 (index.html, commit ea122ef), separado em módulos na Etapa 1. */

/* =========================================================================
   FFMPEG.WASM (lazy-loaded) — transcode webm -> mp4 for wide compatibility
   ========================================================================= */
var ffmpegInstance = null;
var ffmpegLoadingPromise = null;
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
function ensureFfmpegLoaded(){
  if(ffmpegInstance && ffmpegInstance.loaded) return Promise.resolve(ffmpegInstance);
  if(ffmpegLoadingPromise) return ffmpegLoadingPromise;
  ffmpegLoadingPromise = (async function(){
    // Obs.: o pacote @ffmpeg/util (UMD) quebra no navegador ("exports is not defined"),
    // então o download dos arquivos como blob é feito aqui mesmo. O worker também
    // precisa virar blob, senão o navegador bloqueia (origem diferente do unpkg).
    async function toBlobURL(url, mime){
      var resp = await fetch(url);
      if(!resp.ok) throw new Error('HTTP ' + resp.status + ' ao baixar ' + url);
      return URL.createObjectURL(new Blob([await resp.arrayBuffer()], {type: mime}));
    }
    var ffBase = 'https://unpkg.com/@ffmpeg/ffmpeg@0.12.15/dist/umd';
    await loadScriptOnce(ffBase + '/ffmpeg.js');
    var FFmpeg = window.FFmpegWASM.FFmpeg;
    var baseURL = 'https://unpkg.com/@ffmpeg/core@0.12.10/dist/umd';
    var ffmpeg = new FFmpeg();
    var coreURL = await toBlobURL(baseURL + '/ffmpeg-core.js', 'text/javascript');
    var wasmURL = await toBlobURL(baseURL + '/ffmpeg-core.wasm', 'application/wasm');
    var workerBlobURL = await toBlobURL(ffBase + '/814.ffmpeg.js', 'text/javascript');
    var NativeWorker = window.Worker;
    window.Worker = function(url, wopts){
      if(/\.ffmpeg\.js$/.test(String(url))) url = workerBlobURL;
      return new NativeWorker(url, wopts);
    };
    window.Worker.prototype = NativeWorker.prototype;
    try{
      await Promise.race([
        ffmpeg.load({coreURL: coreURL, wasmURL: wasmURL}),
        new Promise(function(_, rej){ setTimeout(function(){ rej(new Error('o conversor não iniciou (tente pelo Chrome/Edge)')); }, 90000); })
      ]);
    } finally { window.Worker = NativeWorker; }
    ffmpegInstance = ffmpeg;
    return ffmpeg;
  })();
  return ffmpegLoadingPromise;
}
export async function transcodeToMp4(webmBlob, fps, isScene){
  var ffmpeg = await ensureFfmpegLoaded();
  var inName = 'in_' + Date.now() + '.webm';
  var outName = 'out_' + Date.now() + '.mp4';
  var buf = new Uint8Array(await webmBlob.arrayBuffer());
  await ffmpeg.writeFile(inName, buf);
  await ffmpeg.exec(['-i', inName, '-r', String(fps || 30), '-c:v', 'mpeg4', '-q:v', isScene ? '5' : '3', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', '-an', outName]);
  var data = await ffmpeg.readFile(outName);
  try{ await ffmpeg.deleteFile(inName); }catch(e){}
  try{ await ffmpeg.deleteFile(outName); }catch(e){}
  return new Blob([data], {type:'video/mp4'});
}
/* =========================================================================
   JSZIP (lazy-loaded) — bundle all clips of a batch into one download
   ========================================================================= */
export function ensureJSZipLoaded(){
  if(window.JSZip) return Promise.resolve(window.JSZip);
  return loadScriptOnce('https://unpkg.com/jszip@3.10.1/dist/jszip.min.js').then(function(){ return window.JSZip; });
}
