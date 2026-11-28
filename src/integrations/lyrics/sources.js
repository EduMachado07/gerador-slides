/* integrations/lyrics/sources.js — Busca de letra: LRCLIB e diagnóstico por fonte.
   Código da v51 (index.html, commit ea122ef), separado em módulos na Etapa 1. */
import { store } from '../../core/store.js';
import { esc } from '../../core/util.js';
import { toast } from '../../ui/dom.js';
import { scheduleSave } from '../../storage/library.js';
import { runLyricsSearch } from './search.js';
import { finishLyricsLoad } from './apply.js';

/* ---- fontes de letra: tempo limite + diagnóstico por fonte (pra nunca "piscar" sem explicar) ---- */
store.lyricsDiag = {};
export function lyricsDiagSet(src, msg){ store.lyricsDiag[src] = msg; }
export function lyricsDiagHtml(){
  var keys = Object.keys(store.lyricsDiag);
  if(!keys.length) return '';
  return '<br><span style="font-size:.74rem;">O que cada fonte respondeu: ' +
    keys.map(function(k){ return esc(k) + ' — ' + esc(store.lyricsDiag[k]); }).join(' · ') + '.</span>';
}
export async function getJsonTO(url, ms, src){
  var ctrl = (typeof AbortController !== 'undefined') ? new AbortController() : null;
  var timer = ctrl ? setTimeout(function(){ ctrl.abort(); }, ms || 12000) : null;
  try{
    var resp = await fetch(url, ctrl ? {signal: ctrl.signal} : undefined);
    if(!resp.ok){
      lyricsDiagSet(src, resp.status === 404 ? 'não tem essa letra' : 'respondeu erro ' + resp.status);
      return null;
    }
    return await resp.json();
  }catch(e){
    var nm = e && e.name;
    lyricsDiagSet(src, nm === 'AbortError' ? 'demorou demais (tempo esgotado)' : (nm === 'SyntaxError' ? 'resposta inválida' : 'sem conexão com essa fonte'));
    return null;
  }finally{ if(timer) clearTimeout(timer); }
}
export async function lrclibSearch(params){
  var data = await getJsonTO('https://lrclib.net/api/search?' + params, 12000, 'LRCLIB');
  if(Array.isArray(data) && !data.length) lyricsDiagSet('LRCLIB', 'sem resultado');
  return Array.isArray(data) ? data : [];
}
export function lrclibPlain(rec){
  if(!rec || rec.instrumental) return '';
  var t = String(rec.plainLyrics || '').replace(/\r\n/g, '\n').trim();
  return t.split('\n').filter(function(l){ return l.trim(); }).length >= 3 ? t : '';
}
export async function tryFetchLyricsLrclib(artist, title){
  var arr = await lrclibSearch('track_name=' + encodeURIComponent(title) + (artist ? '&artist_name=' + encodeURIComponent(artist) : ''));
  if(!arr.length) arr = await lrclibSearch('q=' + encodeURIComponent((String(artist || '') + ' ' + title).trim()));
  for(var i = 0; i < arr.length; i++){ var t = lrclibPlain(arr[i]); if(t) return t; }
  return null;
}
function renderLrclibResults(recs){
  var resultsEl = document.getElementById('lyricsSearchResults');
  resultsEl.innerHTML = recs.map(function(r, i){
    var title = r.trackName || r.name || '(sem título)';
    var sub = [r.artistName, r.albumName].filter(Boolean).join(' · ');
    return '<div class="listItem lyricsResultItem" data-idx="' + i + '" style="cursor:pointer;">' +
      '<div class="meta"><b>' + esc(title) + '</b><span>' + esc(sub) + '</span></div></div>';
  }).join('');
  resultsEl.querySelectorAll('.lyricsResultItem').forEach(function(el){
    el.addEventListener('click', function(){
      var r = recs[parseInt(el.dataset.idx, 10)];
      var title = r.trackName || r.name || '';
      finishLyricsLoad(title, lrclibPlain(r), 'letra de "' + esc(title) + '" carregada (via LRCLIB)');
    });
  });
}

/* Instruções de topo da v51 (eventos e início), na ordem original. */
export function setupLyricsSources(){
/* =========================================================================
   LYRICS SEARCH (lyrics.ovh) — find a song's lyrics instead of typing them.
   ========================================================================= */
document.getElementById('btnToggleVagalumeKey').addEventListener('click', function(){
  var box = document.getElementById('vagalumeKeyBox');
  box.style.display = box.style.display === 'none' ? 'flex' : 'none';
});
document.getElementById('vagalumeApiKeyInput').addEventListener('change', function(e){
  store.state.vagalumeApiKey = e.target.value.trim();
  scheduleSave();
});
document.getElementById('btnOpenGoogleLyrics').addEventListener('click', function(){
  var q = document.getElementById('lyricsSearchQuery').value.trim();
  if(!q){ toast('Digite o nome da música primeiro.'); return; }
  var url = 'https://www.google.com/search?q=' + encodeURIComponent(q + ' letra');
  window.open(url, '_blank', 'noopener');
});
document.getElementById('btnPasteClipboard').addEventListener('click', async function(){
  try{
    var text = await navigator.clipboard.readText();
    if(!text || !text.trim()){ toast('A área de transferência está vazia.'); return; }
    document.getElementById('rawLyrics').value = text.trim();
    toast(document.getElementById('songTitleInput').value.trim() ? 'Colado! Revise e clique em "Dividir em slides".' : 'Colado! Agora digite o título da música e clique em "Dividir em slides".');
  }catch(err){
    toast('Não consegui acessar a área de transferência automaticamente — toque e segure no campo abaixo e escolha "Colar".');
  }
});
document.getElementById('btnSearchLyrics').addEventListener('click', function(){
  runLyricsSearch(document.getElementById('lyricsSearchQuery').value);
});
document.getElementById('lyricsSearchQuery').addEventListener('keydown', function(e){
  if(e.key === 'Enter'){ e.preventDefault(); runLyricsSearch(e.target.value); }
});
}
