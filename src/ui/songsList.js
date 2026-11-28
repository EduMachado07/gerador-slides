/* ui/songsList.js — Lista de músicas.
   Código da v51 (index.html, commit ea122ef), separado em módulos na Etapa 1. */
import { store } from '../core/store.js';
import { esc, stripAccents, uid } from '../core/util.js';
import { toast } from './dom.js';
import { findSong, scheduleSave } from '../storage/library.js';
import { confirmDialog } from './dialogs.js';
import { openSongEditor } from './songEditor.js';
import { renderSugList } from './suggestions.js';
import { bindPackPicks, sendSong } from './share.js';
import { refreshDataCard } from './dataCard.js';

/* =========================================================================
   SONGS: LIST
   ========================================================================= */
store.packPick = {};      /* v52: músicas marcadas pra enviar (id -> true) */
export function renderSongsList(){
  try{ renderSugList(); }catch(e){}
  try{ refreshDataCard(); }catch(e){}
  var list = document.getElementById('songsList');
  if(store.state.songs.length === 0){
    list.innerHTML = '<div class="emptyState">Nenhuma música ainda. Clique em "+ Nova música" para começar.</div>';
    return;
  }
  var order = document.getElementById('songsSortOrder').value || 'newest';
  var sorted = store.state.songs.slice().sort(function(a, b){
    var ta = a.createdAt || 0, tb = b.createdAt || 0;
    return order === 'oldest' ? (ta - tb) : (tb - ta);
  });
  var qs = stripAccents(document.getElementById('songsSearch').value || '').toLowerCase().replace(/\s+/g, ' ').trim();
  if(qs){
    sorted = sorted.filter(function(sg){
      var hay = stripAccents((sg.title || '') + ' ' + (sg.slides || []).map(function(sl){ return (sl.lines || []).map(function(l){ return l.text; }).join(' '); }).join(' ')).toLowerCase();
      return hay.indexOf(qs) >= 0;
    });
    if(!sorted.length){ list.innerHTML = '<div class="emptyState">Nenhuma música combina com "' + esc(document.getElementById('songsSearch').value.trim()) + '". Apague a busca para ver todas.</div>'; return; }
  }
  list.innerHTML = sorted.map(function(song){
    return '' +
      '<div class="listItem" data-song="' + song.id + '">' +
        '<label style="display:flex;align-items:center;padding:0 .6rem 0 .2rem;cursor:pointer;" title="Marcar pra enviar junto com as outras"><input type="checkbox" class="song-pick" data-id="' + song.id + '"' + (store.packPick[song.id] ? ' checked' : '') + ' style="width:20px;height:20px;"></label>' +
        '<div class="meta"><b>' + esc(song.title || '(sem título)') + '</b>' +
        '<span>' + song.slides.length + ' slide(s)</span></div>' +
        '<div class="spacer"></div>' +
        '<button class="btn btn-ghost btn-dup" data-id="' + song.id + '">Duplicar</button>' +
        '<button class="btn btn-ghost btn-send" data-id="' + song.id + '" title="Gera um arquivo pequeno desta música pra mandar por WhatsApp ou e-mail">📤 Enviar</button>' +
        '<button class="btn btn-edit" data-id="' + song.id + '">Editar</button>' +
        '<button class="btn btn-danger btn-del" data-id="' + song.id + '">Excluir</button>' +
      '</div>';
  }).join('');

  list.querySelectorAll('.btn-edit').forEach(function(b){
    b.addEventListener('click', function(){ openSongEditor(findSong(b.dataset.id)); });
  });
  list.querySelectorAll('.btn-del').forEach(function(b){
    b.addEventListener('click', function(){
      confirmDialog('Excluir música', 'Tem certeza que deseja excluir esta música? Essa ação não pode ser desfeita.').then(function(ok){
        if(!ok) return;
        store.state.songs = store.state.songs.filter(function(s){ return s.id !== b.dataset.id; });
        scheduleSave();
        renderSongsList();
        toast('Música excluída.');
      });
    });
  });
  list.querySelectorAll('.btn-send').forEach(function(b){
    b.addEventListener('click', function(){ var sg = findSong(b.dataset.id); if(sg) sendSong(sg); });
  });
  list.querySelectorAll('.btn-dup').forEach(function(b){
    b.addEventListener('click', function(){
      var song = findSong(b.dataset.id);
      if(!song) return;
      var copy = JSON.parse(JSON.stringify(song));
      copy.id = uid();
      copy.createdAt = Date.now();
      copy.title = (song.title || 'Sem título') + ' (cópia)';
      copy.slides.forEach(function(sl){ sl.id = uid(); });
      store.state.songs.push(copy);
      scheduleSave();
      renderSongsList();
      toast('Música duplicada.');
    });
  });
  bindPackPicks(list);
}

/* Instruções de topo da v51 (eventos e início), na ordem original. */
export function setupSongsList(){
document.getElementById('songsSortOrder').addEventListener('change', function(){ renderSongsList(); });
document.getElementById('songsSearch').addEventListener('input', function(){ renderSongsList(); });
document.getElementById('btnNewSong').addEventListener('click', function(){ openSongEditor(null); });
}
