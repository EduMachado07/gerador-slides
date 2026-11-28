/* integrations/lyrics/search.js — Busca de letra progressiva nas 3 fontes.
   Código da v51 (index.html, commit ea122ef), separado em módulos na Etapa 1. */
import { store } from '../../core/store.js';
import { esc } from '../../core/util.js';
import { getJsonTO, lrclibPlain, lrclibSearch, lyricsDiagHtml, lyricsDiagSet } from './sources.js';
import { completeRawLyrics } from '../../ui/autoBuild.js';
import { cleanTitleForLyricsLookup, tryFetchLyrics, tryFetchLyricsVagalume } from './apply.js';
import { normKey } from '../../core/lyrics.js';

/* =========================================================================
   v40 — BUSCA DE LETRA PROGRESSIVA
   Cada letra CONFIRMADA (com texto) aparece na lista assim que é achada, sem esperar as outras.
   Tocar numa para a busca na hora e já monta os slides. "Continuar pesquisando" abre a próxima rodada.
   Rodada 1 (automática, em paralelo): LRCLIB + lyrics.ovh (12 sugestões, 4 por vez).
   Rodada 2: mais sugestões do lyrics.ovh + LRCLIB por título e por termo "limpo".
   Rodada 3: Vagalume (só se o usuário tiver chave). Depois: link do Google + colar.
   ========================================================================= */
store.titleAutoFilled = false;   /* v43: o título foi preenchido pelo app (busca), não digitado por você */
var lyricsSearch = { id: 0, term: '', items: [], keys: {}, stage: 1, ovhList: null, running: 0 };
function lyricsLineCount(t){ return String(t || '').split(/\r?\n/).filter(function(l){ return l.trim(); }).length; }
function lsAlive(sid){ return lyricsSearch.id === sid; }
function lsLastStage(){ return (store.state.vagalumeApiKey || '').trim() ? 3 : 2; }
function lsCleanTerm(term){
  return String(term || '').replace(/[\(\[][^)\]]*[\)\]]/g, ' ')
    .replace(/\b(playback|ao vivo|live|official|oficial|audio|áudio|clipe|letra|lyrics|karaok[eê])\b/gi, ' ')
    .replace(/\s{2,}/g, ' ').trim();
}
export function lsReset(){
  lyricsSearch.id++; lyricsSearch.items = []; lyricsSearch.keys = {}; lyricsSearch.stage = 1; lyricsSearch.ovhList = null; lyricsSearch.running = 0;
  document.getElementById('lyricsSearchResults').innerHTML = '';
  document.getElementById('lyricsMoreRow').style.display = 'none';
  var b = document.getElementById('btnSearchLyrics'); b.disabled = false; b.textContent = '🔎 Buscar letra';
}
function lsStatus(){
  var st = document.getElementById('lyricsSearchStatus'), n = lyricsSearch.items.length, busy = lyricsSearch.running > 0;
  if(n){
    st.innerHTML = '<b>' + n + ' letra' + (n > 1 ? 's' : '') + ' encontrada' + (n > 1 ? 's' : '') + '</b> — toque na música certa.' +
      (busy ? ' <span style="color:var(--muted);">Ainda procurando… (a busca para assim que você tocar numa.)</span>'
            : (lyricsSearch.stage < lsLastStage() ? ' Se nenhuma for a certa, toque em <b>Continuar pesquisando</b>.' : ' Se nenhuma for a certa, use o link do Google abaixo.'));
  } else if(busy){
    st.textContent = 'Procurando… as letras aparecem aqui embaixo assim que forem achadas.';
  } else {
    st.innerHTML = '<b style="color:#ffb4a8;">Ainda não achei nenhuma letra.</b>' + lyricsDiagHtml() +
      (lyricsSearch.stage < lsLastStage() ? ' Toque em <b>Continuar pesquisando</b>.' : ' Use o link do Google abaixo e cole a letra.');
  }
}
function lsMoreLabel(){
  var btn = document.getElementById('btnLyricsMore'), g = document.getElementById('lyricsGoogleLink');
  var done = lyricsSearch.stage >= lsLastStage();
  btn.style.display = done ? 'none' : '';
  btn.textContent = '🔎 Continuar pesquisando';
  g.style.display = done ? '' : 'none';
  g.href = 'https://www.google.com/search?q=' + encodeURIComponent((lyricsSearch.term || '') + ' letra');
}
function lsTrack(sid, p){
  lyricsSearch.running++;
  return Promise.resolve(p).catch(function(e){ lyricsDiagSet('app', String(e && e.message || e)); }).then(function(){
    if(!lsAlive(sid)) return;
    lyricsSearch.running = Math.max(0, lyricsSearch.running - 1);
    if(lyricsSearch.running === 0){ var b = document.getElementById('btnSearchLyrics'); b.textContent = '🔎 Buscar letra'; }
    lsStatus();
  });
}
function lsAddItem(sid, it){
  if(!lsAlive(sid) || lyricsLineCount(it.lyrics) < 3) return;
  var k = normKey(String(it.artist || '') + ' ' + cleanTitleForLyricsLookup(it.title));
  if(lyricsSearch.keys[k]) return;
  lyricsSearch.keys[k] = true;
  lyricsSearch.items.push(it);
  var idx = lyricsSearch.items.length - 1;
  var div = document.createElement('div');
  div.className = 'listItem lyricsResultItem';
  div.style.cursor = 'pointer';
  div.dataset.idx = String(idx);
  div.innerHTML = '<div class="meta"><b>' + esc(it.title) + '</b><span>' + esc([it.artist, it.album].filter(Boolean).join(' · ')) +
    ' · <span style="color:var(--gold);">✓ letra pronta (' + esc(it.source) + ')</span></span></div>';
  div.addEventListener('click', function(){ lsPick(idx); });
  document.getElementById('lyricsSearchResults').appendChild(div);
  lsStatus();
}
async function lsLrclib(sid, params){
  var arr = await lrclibSearch(params);
  if(!lsAlive(sid)) return;
  arr.forEach(function(r){
    var t = lrclibPlain(r);
    if(t) lsAddItem(sid, { title: r.trackName || r.name || '(sem título)', artist: r.artistName || '', album: r.albumName || '', source: 'LRCLIB', lyrics: t });
  });
}
async function lsOvhList(sid, term){
  if(lyricsSearch.ovhList) return lyricsSearch.ovhList;
  var sug = await getJsonTO('https://api.lyrics.ovh/suggest/' + encodeURIComponent(term), 12000, 'lyrics.ovh');
  var list = ((sug && sug.data) || []).filter(function(t){ return (t.title || t.title_short) && t.artist && t.artist.name; });
  if(lsAlive(sid)) lyricsSearch.ovhList = list;
  return list;
}
async function lsOvhProbe(sid, term, from, to){
  var list = (await lsOvhList(sid, term)).slice(from, to);
  var pos = 0;
  async function worker(){
    while(lsAlive(sid) && pos < list.length){
      var tr = list[pos++];
      var title = tr.title || tr.title_short, artist = tr.artist.name;
      var cands = [title], cl = cleanTitleForLyricsLookup(title);
      if(cl && cl !== title) cands.push(cl);
      for(var c = 0; c < cands.length && lsAlive(sid); c++){
        var lyr = await tryFetchLyrics(artist, cands[c]);
        if(lyr && lyricsLineCount(lyr) >= 3){
          lsAddItem(sid, { title: title, artist: artist, album: (tr.album && tr.album.title) || '', source: 'lyrics.ovh', lyrics: lyr });
          break;
        }
      }
    }
  }
  await Promise.all([worker(), worker(), worker(), worker()]);
}
async function lsVagalume(sid, term, key){
  var list = (await lsOvhList(sid, term)).slice(0, 8);
  for(var j = 0; j < list.length && lsAlive(sid); j++){
    var tr = list[j];
    try{
      var vr = await tryFetchLyricsVagalume(tr.artist.name, tr.title || tr.title_short, key);
      if(vr && vr.text) lsAddItem(sid, { title: tr.title || tr.title_short, artist: tr.artist.name, album: '', source: 'Vagalume', lyrics: vr.text });
    }catch(e){ lyricsDiagSet('Vagalume', 'sem conexão com essa fonte'); }
  }
}
function lsRunStage(sid, stage, term){
  var key = (store.state.vagalumeApiKey || '').trim();
  if(stage === 1){
    lsTrack(sid, lsLrclib(sid, 'q=' + encodeURIComponent(term)));
    lsTrack(sid, lsOvhProbe(sid, term, 0, 12));
  } else if(stage === 2){
    var cl = lsCleanTerm(term);
    lsTrack(sid, lsOvhProbe(sid, term, 12, 25));
    lsTrack(sid, lsLrclib(sid, 'track_name=' + encodeURIComponent(term)));
    if(cl && cl !== term) lsTrack(sid, lsLrclib(sid, 'q=' + encodeURIComponent(cl)));
  } else if(stage === 3 && key){
    lsTrack(sid, lsVagalume(sid, term, key));
  }
}
export function runLyricsSearch(term){
  term = (term || '').trim();
  var statusEl = document.getElementById('lyricsSearchStatus');
  if(!term){   /* v43: busca vazia → usa o título que você já digitou */
    var tt = document.getElementById('songTitleInput').value.trim();
    if(tt){ term = tt; document.getElementById('lyricsSearchQuery').value = tt; }
  }
  if(!term){ statusEl.textContent = 'Digite o nome da música (aqui ou no título lá em cima) e, se souber, o artista.'; return; }
  lsReset();
  store.lyricsDiag = {};
  lyricsSearch.term = term;
  document.getElementById('btnSearchLyrics').textContent = '⏳ Procurando…';
  document.getElementById('lyricsMoreRow').style.display = 'flex';
  lsRunStage(lyricsSearch.id, 1, term);
  lsMoreLabel();
  lsStatus();
}
function lsPick(idx){
  var it = lyricsSearch.items[idx];
  if(!it) return;
  var term = lyricsSearch.term;
  lsReset();   /* para tudo que ainda estava procurando */
  completeRawLyrics(it.title, it.lyrics, it.source, { term: term });     /* v48: só traz a letra crua */
}

/* Instruções de topo da v51 (eventos e início), na ordem original. */
export function setupLyricsSearch(){
document.getElementById('btnLyricsMore').addEventListener('click', function(){
  if(lyricsSearch.stage >= lsLastStage()) return;
  lyricsSearch.stage++;
  lsRunStage(lyricsSearch.id, lyricsSearch.stage, lyricsSearch.term);
  lsMoreLabel();
  lsStatus();
});
}
