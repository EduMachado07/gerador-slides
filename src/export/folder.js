/* export/folder.js — Pasta "Slides prontos": 1 subpasta por música.
   Código da v51 (index.html, commit ea122ef), separado em módulos na Etapa 1. */
import { store } from '../core/store.js';
import { toast } from '../ui/dom.js';
import { dbGet, dbSet } from '../storage/db.js';
import { confirmDialog } from '../ui/dialogs.js';
import { fsKnown } from '../ui/exportMarks.js';
import { emitGen } from './genEvents.js';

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
/* Etapa 4 (D-054): o cartão da pasta é desenhado por quem escuta o aviso 'folder'. */
export function fsRender(){ emitGen('folder'); }
/** Botão "Escolher pasta": devolve o nome da pasta ou null (cancelado ou erro). */
export async function pickSaveDir(){
  if(!FS_OK) return null;
  try{
    var h = await window.showDirectoryPicker({id:'slidesprontos', mode:'readwrite', startIn:'documents'});
    saveDir.handle = h; saveDir.perm = 'granted'; fsKnown.folder = null;
    try{ await dbSet('saveDirHandle', h); }catch(e){ toast('Pasta escolhida, mas não consegui lembrar dela pra próxima vez.'); }
    fsRender();
    toast('Pasta escolhida: ' + h.name);
    return h.name;
  }catch(err){
    if(err && err.name === 'AbortError') return null;
    toast('Não consegui usar essa pasta: ' + (err && err.message ? err.message : err));
    return null;
  }
}
/** Pede de novo a permissão de gravar na pasta (dentro de um clique). */
export async function fsRequestPerm(){
  if(!saveDir.handle) return 'none';
  try{
    var pm = await saveDir.handle.queryPermission({mode:'readwrite'});
    if(pm !== 'granted') pm = await saveDir.handle.requestPermission({mode:'readwrite'});
    saveDir.perm = pm;
  }catch(e){ saveDir.perm = 'prompt'; }
  fsRender();
  return saveDir.perm;
}
/** Esquece a pasta "Slides prontos" (os vídeos voltam para a lista, para baixar). */
export async function forgetSaveDir(){
  saveDir.handle = null; saveDir.perm = 'none'; fsKnown.folder = null;
  try{ await dbSet('saveDirHandle', null); }catch(e){}
  fsRender();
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
export function fsRenderStale(){ emitGen('stale'); }
/* iPhone e outros navegadores sem showDirectoryPicker (D-068): os MP4 de 1 música vão para a folha de
   compartilhar ("Salvar em Arquivos"). Só 1 música por vez, para não juntar muitos vídeos na memória.
   Devolve 'shared', 'cancel' (o usuário fechou a folha), 'empty' (nenhum vídeo na memória) ou
   'unsupported' (o navegador não compartilha esses arquivos: quem chama baixa o ZIP). Outros erros sobem. */
export async function shareSongVideos(items, title){
  var files = (items || []).filter(function(r){ return r && r.blob; })
    .map(function(r){ return new File([r.blob], r.name, {type: r.blob.type || 'video/mp4'}); });
  if(!files.length) return 'empty';
  var nav = window.navigator;
  try{ if(!nav.share || !nav.canShare || !nav.canShare({files: files})) return 'unsupported'; }
  catch(e){ return 'unsupported'; }
  try{ await nav.share({files: files, title: title || ''}); return 'shared'; }
  catch(err){ if(err && err.name === 'AbortError') return 'cancel'; throw err; }
}
/** Botão "Apagar antigos": apaga os vídeos que sobraram de gerações anteriores (com confirmação). */
export async function deleteStale(){
  var ok = await confirmDialog('Apagar vídeos antigos?', 'Vou apagar ' + store.fsStale.length + ' vídeo(s) que sobraram de gerações anteriores. Os vídeos desta geração ficam. Não dá pra desfazer.');
  if(!ok) return;
  var fail = 0;
  for(var k = 0; k < store.fsStale.length; k++){
    try{ await store.fsRun.dirs[store.fsStale[k].folder].removeEntry(store.fsStale[k].name); }catch(e){ fail++; }
  }
  var n = store.fsStale.length - fail;
  store.fsStale = []; fsRenderStale();
  toast(fail ? (n + ' apagado(s); ' + fail + ' não consegui apagar.') : 'Vídeos antigos apagados.');
}
