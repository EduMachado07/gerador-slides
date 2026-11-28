/* export/folder.js — Pasta "Slides prontos": 1 subpasta por música.
   Código da v51 (index.html, commit ea122ef), separado em módulos na Etapa 1. */
import { store } from '../core/store.js';
import { esc } from '../core/util.js';
import { toast } from '../ui/dom.js';
import { dbGet, dbSet } from '../storage/db.js';
import { confirmDialog } from '../ui/dialogs.js';
import { fsKnown } from '../ui/exportMarks.js';

/* =========================================================================
   EXPORT ORCHESTRATION
   ========================================================================= */
/* =========================================================================
   v43 — PASTA "SLIDES PRONTOS": cada vídeo é gravado direto no disco, numa subpasta por música
   (File System Access API — Chrome/Edge no computador). Sem pasta ou sem suporte: lista + zip, como antes.
   ========================================================================= */
export var FS_OK = (typeof window.showDirectoryPicker === 'function');
export var saveDir = { handle:null, perm:'none' };      /* perm: 'granted' | 'prompt' | 'none' */
store.fsRun = { dirs:{}, written:{} };             /* subpastas abertas e nomes gravados nesta geração */
store.fsStale = [];
export function fsRender(){
  var st = document.getElementById('exportFolderStatus'), hint = document.getElementById('exportFolderHint'), btn = document.getElementById('btnPickExportFolder');
  if(!st) return;
  if(!FS_OK){
    st.textContent = 'Este navegador não grava direto em pasta — os vídeos ficam na lista abaixo, pra baixar.';
    hint.innerHTML = 'Pra salvar direto numa pasta (uma subpasta por música), use o <b>Chrome ou o Edge no computador</b>.';
    btn.style.display = 'none';
    return;
  }
  btn.style.display = '';
  if(!saveDir.handle){
    st.textContent = 'Nenhuma pasta escolhida — os vídeos ficam na lista abaixo, pra baixar.';
    hint.innerHTML = 'Crie uma pasta chamada <b>Slides prontos</b> (dentro de Documentos, por exemplo) e escolha ela aqui, uma vez só. O Chrome não deixa escolher Documentos, Downloads ou Área de Trabalho direto — tem que ser uma pasta dentro deles. Cada música vira uma subpasta.';
    btn.textContent = '📁 Escolher pasta';
    return;
  }
  st.innerHTML = '✓ Salvando em: <b>' + esc(saveDir.handle.name) + '</b>' + (saveDir.perm === 'granted' ? '' : ' <span style="color:var(--muted);">(o Chrome vai pedir permissão ao tocar em Gerar)</span>');
  hint.innerHTML = 'Cada música vira uma subpasta com o nome que você deu a ela, e cada vídeo é gravado ali assim que fica pronto — sem zip e sem gastar memória.';
  btn.textContent = '📁 Trocar pasta';
}
export async function fsInit(){
  if(FS_OK){
    try{
      var h = await dbGet('saveDirHandle');
      if(h && h.kind === 'directory'){
        saveDir.handle = h;
        try{ saveDir.perm = await h.queryPermission({mode:'readwrite'}); }catch(e){ saveDir.perm = 'prompt'; }
      }
    }catch(e){}
  }
  fsRender();
}
export async function fsSaveVideo(folderName, fileName, blob){
  var dir = store.fsRun.dirs[folderName];
  if(!dir){ dir = await saveDir.handle.getDirectoryHandle(folderName, {create:true}); store.fsRun.dirs[folderName] = dir; }
  var fh = await dir.getFileHandle(fileName, {create:true});
  var w = await fh.createWritable();
  try{ await w.write(blob); await w.close(); }
  catch(e){ try{ await w.abort(); }catch(_){} throw e; }
  (store.fsRun.written[folderName] = store.fsRun.written[folderName] || {})[fileName] = true;
}
/* Etapa 3, tarefa 4: arquivo do vídeo na subpasta da música, para a gravação em fluxo.
   existed: o arquivo já existia. Se a geração falha, fsDropVideo apaga só o arquivo novo (vazio). */
export async function fsOpenVideo(folderName, fileName){
  var dir = store.fsRun.dirs[folderName];
  if(!dir){ dir = await saveDir.handle.getDirectoryHandle(folderName, {create:true}); store.fsRun.dirs[folderName] = dir; }
  var existed = true, fh;
  try{ fh = await dir.getFileHandle(fileName); }
  catch(e){ existed = false; fh = await dir.getFileHandle(fileName, {create:true}); }
  return { handle: fh, existed: existed, dir: dir, folder: folderName, name: fileName };
}
export function fsMarkWritten(v){ (store.fsRun.written[v.folder] = store.fsRun.written[v.folder] || {})[v.name] = true; }
export async function fsDropVideo(v){ if(v && !v.existed){ try{ await v.dir.removeEntry(v.name); }catch(e){} } }
export async function fsFindStale(){
  var out = [];
  for(var fn in store.fsRun.written){
    var dir = store.fsRun.dirs[fn];
    if(!dir) continue;
    for await (var pair of dir.entries()){
      if(pair[1].kind === 'file' && /\.(mp4|webm)$/i.test(pair[0]) && !store.fsRun.written[fn][pair[0]]) out.push({folder:fn, name:pair[0]});
    }
  }
  return out;
}
export function fsRenderStale(){
  var box = document.getElementById('exportStaleBox');
  if(!store.fsStale.length){ box.style.display = 'none'; box.innerHTML = ''; return; }
  var ex = store.fsStale.slice(0,3).map(function(x){ return esc(x.name); }).join(', ') + (store.fsStale.length > 3 ? '…' : '');
  var pastas = {}; store.fsStale.forEach(function(x){ pastas[x.folder] = 1; });
  box.innerHTML = '<b>⚠ Sobraram vídeos antigos na pasta</b>' +
    '<div class="statusLine" style="margin:.35rem 0;">Em <b>' + esc(Object.keys(pastas).join(', ')) + '</b> há ' + store.fsStale.length + ' vídeo(s) de uma geração anterior (' + ex + '). Se você selecionar tudo no Holyrics, eles entram junto.</div>' +
    '<button class="btn btn-danger" id="btnDeleteStale" type="button">🗑 Apagar antigos (' + store.fsStale.length + ')</button>';
  box.style.display = '';
  document.getElementById('btnDeleteStale').addEventListener('click', async function(){
    var ok = await confirmDialog('Apagar vídeos antigos?', 'Vou apagar ' + store.fsStale.length + ' vídeo(s) que sobraram de gerações anteriores. Os vídeos desta geração ficam. Não dá pra desfazer.');
    if(!ok) return;
    var fail = 0;
    for(var k = 0; k < store.fsStale.length; k++){
      try{ await store.fsRun.dirs[store.fsStale[k].folder].removeEntry(store.fsStale[k].name); }catch(e){ fail++; }
    }
    var n = store.fsStale.length - fail;
    store.fsStale = []; fsRenderStale();
    toast(fail ? (n + ' apagado(s); ' + fail + ' não consegui apagar.') : 'Vídeos antigos apagados.');
  });
}

/* Instruções de topo da v51 (eventos e início), na ordem original. */
export function setupFolder(){
document.getElementById('btnPickExportFolder').addEventListener('click', async function(){
  if(!FS_OK) return;
  try{
    var h = await window.showDirectoryPicker({id:'slidesprontos', mode:'readwrite', startIn:'documents'});
    saveDir.handle = h; saveDir.perm = 'granted'; fsKnown.folder = null;
    try{ await dbSet('saveDirHandle', h); }catch(e){ toast('Pasta escolhida, mas não consegui lembrar dela pra próxima vez.'); }
    fsRender();
    toast('Pasta escolhida: ' + h.name);
  }catch(err){
    if(err && err.name === 'AbortError') return;
    toast('Não consegui usar essa pasta: ' + (err && err.message ? err.message : err));
  }
});
}
