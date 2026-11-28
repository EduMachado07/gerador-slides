/* ui/undo.js — Desfazer e refazer no editor da música.
   Código da v51 (index.html, commit ea122ef), separado em módulos na Etapa 1. */
import { store } from '../core/store.js';
import { toast } from './dom.js';
import { refreshGhost } from '../core/style.js';
import { scheduleSave } from '../storage/library.js';
import { activeView, showView } from './nav.js';
import { renderSongsList } from './songsList.js';
import { refreshStyleSelects, renderSongBgControl, requireTitle } from './songEditor.js';
import { renderSlidesEditor } from './slidesEditor.js';
import { autoSaveLive } from './autoBuild.js';

/* =========================================================================
   v46 — DESFAZER PASSO A PASSO no editor da música.
   Guarda uma "foto" da música a cada passo (clique, troca de campo, mudança de slide) e volta uma por vez.
   Textos grandes (imagens/vídeos de fundo em data URL) entram na foto só como referência, pra não pesar na memória.
   ========================================================================= */
var undoStack = [], redoStack = [], undoLast = null, undoBlobs = [], undoBlobIds = new Map(), UNDO_MAX = 60;
function undoSnap(){
  return JSON.stringify(store.editingSong, function(k, v){
    if(typeof v === 'string' && v.length > 3000){
      var id = undoBlobIds.get(v);
      if(id === undefined){ id = undoBlobs.length; undoBlobs.push(v); undoBlobIds.set(v, id); }
      return '\u0001B' + id;
    }
    return v;
  });
}
function undoParse(snap){
  return JSON.parse(snap, function(k, v){
    if(typeof v === 'string' && v.charCodeAt(0) === 1 && v.charAt(1) === 'B') return undoBlobs[parseInt(v.slice(2), 10)];
    return v;
  });
}
function undoUpdateBtn(){
  document.querySelectorAll('.undoBtn').forEach(function(b){
    b.disabled = undoStack.length === 0;
    b.textContent = undoStack.length ? '↶ Desfazer (' + undoStack.length + ')' : '↶ Desfazer';
  });
  document.querySelectorAll('.redoBtn').forEach(function(b){
    b.disabled = redoStack.length === 0;
    b.textContent = redoStack.length ? '↷ Refazer (' + redoStack.length + ')' : '↷ Refazer';
  });
}
export function undoReset(){
  undoStack = []; redoStack = []; undoBlobs = []; undoBlobIds = new Map();
  undoLast = store.editingSong ? undoSnap() : null;
  undoUpdateBtn();
}
export function undoCheckpoint(){
  if(!store.editingSong || !undoBlobIds) return;
  var cur = undoSnap();
  if(undoLast === null){ undoLast = cur; return; }
  if(cur === undoLast) return;
  undoStack.push(undoLast);
  if(undoStack.length > UNDO_MAX) undoStack.shift();
  undoLast = cur;
  redoStack = [];                   /* v48: uma mudança nova apaga o "refazer" (o futuro desfeito não vale mais) */
  undoUpdateBtn();
}
function undoStep(){
  undoCheckpoint();                 /* pega qualquer mudança que ainda não virou passo */
  if(!undoStack.length){ toast('Nada para desfazer.'); return; }
  var prev = undoStack.pop();
  redoStack.push(undoLast);         /* v48: o estado de agora vira o "refazer" */
  store.editingSong = undoParse(prev);
  undoLast = prev;
  store.selectedSlideIndices = new Set();
  refreshStyleSelects();
  renderSongBgControl();
  renderSlidesEditor();
  undoUpdateBtn();
  autoSaveLive();
  toast('Desfeito.');
}
function redoStep(){
  undoCheckpoint();                 /* se tem mudança pendente, ela apaga o refazer (e avisa abaixo) */
  if(!redoStack.length){ toast('Nada para refazer.'); return; }
  var nxt = redoStack.pop();
  undoStack.push(undoLast);
  store.editingSong = undoParse(nxt);
  undoLast = nxt;
  store.selectedSlideIndices = new Set();
  refreshStyleSelects();
  renderSongBgControl();
  renderSlidesEditor();
  undoUpdateBtn();
  autoSaveLive();
  toast('Refeito.');
}

/* Instruções de topo da v51 (eventos e início), na ordem original. */
export function setupUndo(){
(function(){
  var view = document.getElementById('view-songEditor');
  view.addEventListener('click', function(e){
    if(e.target.closest && e.target.closest('.undoBtn, .redoBtn')) return;
    undoCheckpoint();               /* o clique já rodou o handler do botão: se mudou a música, vira um passo */
  });
  view.addEventListener('change', function(){ undoCheckpoint(); });
  document.querySelectorAll('.undoBtn').forEach(function(b){ b.addEventListener('click', undoStep); });
  document.querySelectorAll('.redoBtn').forEach(function(b){ b.addEventListener('click', redoStep); });
  document.addEventListener('keydown', function(e){
    if(activeView !== 'songEditor') return;
    if(!(e.ctrlKey || e.metaKey) || e.altKey) return;
    var kk = String(e.key).toLowerCase(), isRedoKey = (kk === 'y' && !e.shiftKey) || (kk === 'z' && e.shiftKey);
    if(!isRedoKey && !(kk === 'z' && !e.shiftKey)) return;
    var t = e.target, tag = t && t.tagName;
    /* dentro de um campo de texto o Ctrl+Z continua sendo o do próprio campo (desfaz a digitação) */
    if(tag === 'TEXTAREA' || tag === 'SELECT' || (tag === 'INPUT' && !/^(checkbox|radio|button|range|color|file)$/.test(t.type))) return;
    e.preventDefault();
    if(isRedoKey) redoStep(); else undoStep();
  });
})();
document.getElementById('btnSaveSong').addEventListener('click', function(){
  if(!requireTitle()) return;
  store.editingSong.title = document.getElementById('songTitleInput').value.trim() || 'Sem título';
  refreshGhost(store.editingSong);
  var idx = store.state.songs.findIndex(function(s){ return s.id === store.editingSong.id; });
  if(idx >= 0) store.state.songs[idx] = store.editingSong; else store.state.songs.push(store.editingSong);
  scheduleSave();
  renderSongsList();
  showView('songs');
  toast('Música salva.');
});
}
