/* export/cutter.js — Corte de vídeo na thread da interface (Etapa 5, função 9.1, D-063). Sem tela: a tela recebe os avisos.
   - Corta cada parte no Web Worker do corte (cutWorker.js). Se o worker não abre, corta na thread principal.
   - Grava as partes em "Slides prontos/<nome do arquivo>/". Sem pasta, guarda as partes para o ZIP.
   - Miniatura do primeiro quadro de cada parte. */
import { ALL_FORMATS, BlobSource, CanvasSink, Input } from 'mediabunny';
import { cutFolderName } from '../core/cutPlan.js';
import { FS_OK, fsRender, saveDir } from './folder.js';
import { ensureJSZipLoaded } from './compat.js';
import { cutPart, makeCutCancelError, probeCutSource } from './cutVideo.js';

export { probeCutSource };

var W = { worker: null, failed: false, seq: 0, pending: {} };
var run = { active: false, cancel: false, id: 0, viaWorker: false, mainConv: null };

function failWorker(message){
  if(W.worker){ try{ W.worker.terminate(); }catch(e){} }
  W.worker = null; W.failed = true;
  Object.keys(W.pending).forEach(function(id){ var p = W.pending[id]; delete W.pending[id]; p.reject(Object.assign(new Error(message), { crashed: true })); });
}
function worker(){
  if(W.worker || W.failed) return W.worker;
  try{ W.worker = new Worker(new URL('./cutWorker.js', import.meta.url), { type: 'module' }); }
  catch(e){ W.failed = true; return null; }
  W.worker.onmessage = function(e){
    var m = e.data || {}, p = W.pending[m.id];
    if(!p) return;
    if(m.type === 'progress'){ p.onProgress(m.frac); return; }
    delete W.pending[m.id];
    if(m.type === 'done') p.resolve(m.buffer);
    else p.reject(m.cancelled ? makeCutCancelError() : new Error(m.message));
  };
  W.worker.onerror = function(ev){ if(ev && ev.preventDefault) ev.preventDefault(); failWorker('o corte em segundo plano parou'); };
  return W.worker;
}
function cutInWorker(file, seg, onProgress){
  var w = worker();
  if(!w) return null;
  var id = ++W.seq;
  run.id = id;
  return new Promise(function(resolve, reject){
    W.pending[id] = { resolve: resolve, reject: reject, onProgress: onProgress };
    try{ w.postMessage({ type: 'cut', id: id, file: file, seg: { trimStart: seg.trimStart, trimEnd: seg.trimEnd } }); }
    catch(e){ delete W.pending[id]; reject(Object.assign(e, { crashed: true })); }
  });
}
async function cutOne(file, seg, onProgress){
  var p = cutInWorker(file, seg, onProgress);
  if(p){
    try{ return await p; }
    catch(e){ if(!e.crashed) throw e; }
  }
  /* Reserva: thread principal (a tela pode ficar mais lenta durante o corte). */
  return cutPart(file, seg, { onProgress: onProgress, onConversion: function(c){ run.mainConv = c; if(run.cancel) c.cancel(); } });
}

/** Pede a permissão da pasta "Slides prontos" (dentro do clique). Devolve a subpasta ou null (sem pasta: ZIP). */
async function openTargetDir(folder){
  if(!FS_OK || !saveDir.handle) return null;
  var pm = 'denied';
  try{ pm = await saveDir.handle.queryPermission({ mode: 'readwrite' }); if(pm !== 'granted') pm = await saveDir.handle.requestPermission({ mode: 'readwrite' }); }
  catch(e){ pm = 'denied'; }
  saveDir.perm = pm; fsRender();
  if(pm !== 'granted') throw new Error('Sem permissão para gravar na pasta Slides prontos. Toque em Permitir quando o Chrome perguntar.');
  return saveDir.handle.getDirectoryHandle(folder, { create: true });
}
async function writeFile(dir, name, buffer){
  var fh = await dir.getFileHandle(name, { create: true });
  var w = await fh.createWritable();
  try{ await w.write(buffer); await w.close(); }
  catch(e){ try{ await w.abort(); }catch(_){} throw new Error('Não consegui gravar ' + name + ' na pasta: ' + (e && e.message ? e.message : e)); }
}

export function cutRunning(){ return run.active; }

/** Botão "Cancelar": para a parte atual; as partes prontas ficam. */
export function cancelCut(){
  if(!run.active) return;
  run.cancel = true;
  if(W.worker && W.pending[run.id]) W.worker.postMessage({ type: 'cancel', id: run.id });
  if(run.mainConv) run.mainConv.cancel();
}

/* Corta as partes alinhadas (core/cutPlan.ts, alignToFrames), uma depois da outra.
   on(event): { type:'part', index, status:'cortando'|'pronto'|'erro'|'cancelado', frac?, error? }
   Devolve { folder, dirName, saved, done, failed, cancelled, files:[{ name, blob }] } (files só sem pasta). */
export async function runCut(file, parts, on){
  if(run.active) return null;
  var folder = cutFolderName(file.name);
  run = { active: true, cancel: false, id: 0, mainConv: null };
  var res = { folder: folder, dirName: null, saved: false, done: 0, failed: 0, cancelled: false, files: [] };
  try{
    var dir = await openTargetDir(folder);
    res.saved = !!dir; res.dirName = dir ? saveDir.handle.name : null;
    for(var i = 0; i < parts.length; i++){
      var p = parts[i];
      if(run.cancel){ on({ type: 'part', index: p.index, status: 'cancelado' }); continue; }
      on({ type: 'part', index: p.index, status: 'cortando', frac: 0 });
      try{
        var buf = await cutOne(file, p, function(f){ on({ type: 'part', index: p.index, status: 'cortando', frac: f }); });
        if(dir) await writeFile(dir, p.fileName, buf);
        else res.files.push({ name: p.fileName, blob: new Blob([buf], { type: 'video/mp4' }) });
        res.done++;
        on({ type: 'part', index: p.index, status: 'pronto', frac: 1 });
      }catch(err){
        if(err && err.cancelled){ on({ type: 'part', index: p.index, status: 'cancelado' }); continue; }
        res.failed++;
        on({ type: 'part', index: p.index, status: 'erro', error: err && err.message ? err.message : String(err) });
      }
    }
    res.cancelled = run.cancel;
    return res;
  }finally{
    run.active = false; run.mainConv = null;
  }
}

/** Botão "Baixar ZIP": as partes cortadas sem pasta. */
export async function downloadCutZip(res){
  var JSZip = await ensureJSZipLoaded();
  var zip = new JSZip();
  res.files.forEach(function(f){ zip.file(f.name, f.blob); });
  var blob = await zip.generateAsync({ type: 'blob' });
  var url = URL.createObjectURL(blob);
  var a = document.createElement('a');
  a.href = url; a.download = res.folder + '.zip';
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(function(){ URL.revokeObjectURL(url); }, 60000);
}

/** Miniaturas (URL de imagem) do primeiro quadro de cada parte, nos tempos `times` do arquivo. */
export async function cutThumbs(file, times, width){
  var input = new Input({ source: new BlobSource(file), formats: ALL_FORMATS });
  var out = [];
  try{
    var track = await input.getPrimaryVideoTrack();
    var sink = new CanvasSink(track, { width: width || 160, poolSize: 0 });
    for await (var wc of sink.canvasesAtTimestamps(times)){
      if(!wc){ out.push(null); continue; }
      var c = wc.canvas;
      var blob = c.convertToBlob ? await c.convertToBlob({ type: 'image/jpeg', quality: 0.8 })
        : await new Promise(function(r){ c.toBlob(r, 'image/jpeg', 0.8); });
      out.push(blob ? URL.createObjectURL(blob) : null);
    }
  }finally{
    try{ input.dispose(); }catch(e){}
  }
  return out;
}
