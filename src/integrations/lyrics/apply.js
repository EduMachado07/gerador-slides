/* integrations/lyrics/apply.js — Busca de letra: resultados, lyrics.ovh, Vagalume e aplicação.
   Código da v51 (index.html, commit ea122ef), separado em módulos na Etapa 1. */
import { store } from '../../core/store.js';
import { esc } from '../../core/util.js';
import { toast } from '../../ui/dom.js';
import { getJsonTO, lyricsDiagHtml, lyricsDiagSet, tryFetchLyricsLrclib } from './sources.js';

function renderLyricsResults(list){
  var resultsEl = document.getElementById('lyricsSearchResults');
  resultsEl.innerHTML = list.map(function(t, i){
    var title = t.title || t.title_short || '(sem título)';
    var artist = (t.artist && t.artist.name) || '';
    return '<div class="listItem lyricsResultItem" data-idx="' + i + '" style="cursor:pointer;">' +
      '<div class="meta"><b>' + esc(title) + '</b><span>' + esc(artist) + '</span></div>' +
    '</div>';
  }).join('');
  resultsEl.querySelectorAll('.lyricsResultItem').forEach(function(el){
    el.addEventListener('click', function(){
      var idx = parseInt(el.dataset.idx, 10);
      applyLyricsResult(list[idx]);
    });
  });
}
export function cleanTitleForLyricsLookup(title){
  return String(title||'').replace(/\s*[\(\[][^)\]]*[\)\]]\s*/g, ' ').replace(/\s{2,}/g, ' ').trim();
}
export async function tryFetchLyrics(artist, title){
  var data = await getJsonTO('https://api.lyrics.ovh/v1/' + encodeURIComponent(artist) + '/' + encodeURIComponent(title), 12000, 'lyrics.ovh');
  return (data && data.lyrics) ? data.lyrics : null;
}
export async function tryFetchLyricsVagalume(artist, title, apiKey){
  var url = 'https://api.vagalume.com.br/search.php?art=' + encodeURIComponent(artist) +
    '&mus=' + encodeURIComponent(title) + '&apikey=' + encodeURIComponent(apiKey);
  var resp = await fetch(url);
  if(!resp.ok) return null;
  var data = await resp.json();
  if((data.type === 'exact' || data.type === 'aprox') && data.mus && data.mus[0] && data.mus[0].text){
    return { text: data.mus[0].text, url: data.mus[0].url || '' };
  }
  return null;
}
async function applyLyricsResult(track){
  var statusEl = document.getElementById('lyricsSearchStatus');
  var title = track.title || track.title_short || '';
  var artist = (track.artist && track.artist.name) || '';
  statusEl.textContent = 'Buscando letra de "' + title + '"…';
  statusEl.scrollIntoView({block:'nearest', behavior:'smooth'});
  store.lyricsDiag = {};
  try{
    var candidates = [title];
    var cleaned = cleanTitleForLyricsLookup(title);
    if(cleaned && cleaned !== title) candidates.push(cleaned);

    for(var i=0; i<candidates.length; i++){
      var lyrics = await tryFetchLyrics(artist, candidates[i]);
      if(lyrics){
        finishLyricsLoad(title, lyrics, 'letra de "' + esc(title) + '" carregada (via lyrics.ovh)');
        return;
      }
    }

    statusEl.textContent = 'Não achei nessa fonte — tentando outra (LRCLIB)…';
    for(var k=0; k<candidates.length; k++){
      var lr = await tryFetchLyricsLrclib(artist, candidates[k]);
      if(lr){
        finishLyricsLoad(title, lr, 'letra de "' + esc(title) + '" carregada (via LRCLIB)');
        return;
      }
    }

    var vagalumeKey = (store.state.vagalumeApiKey || '').trim();
    if(vagalumeKey){
      statusEl.textContent = 'Tentando na Vagalume…';
      for(var j=0; j<candidates.length; j++){
        try{
          var vres = await tryFetchLyricsVagalume(artist, candidates[j], vagalumeKey);
          if(vres){
            finishLyricsLoad(title, vres.text,
              'letra de "' + esc(title) + '" carregada (via <a href="' + esc(vres.url) + '" target="_blank" rel="noopener" style="color:var(--gold);">Vagalume ↗</a>)');
            return;
          }
        }catch(err){ lyricsDiagSet('Vagalume', 'sem conexão com essa fonte'); }
      }
    }
  }catch(e){ lyricsDiagSet('app', String(e && e.message || e)); }

  var googleUrl = 'https://www.google.com/search?q=' + encodeURIComponent(artist + ' ' + title + ' letras');
  statusEl.innerHTML = '<b style="color:#ffb4a8;">Não encontrei a letra de "' + esc(title) + '" nas fontes automáticas.</b>' + lyricsDiagHtml() +
    '<br><a href="' + googleUrl + '" target="_blank" rel="noopener" style="color:var(--gold);">Buscar no Google ↗</a>, copie a letra e toque em <b>📋 Colar da área de transferência</b> (ou cole no campo abaixo). Também dá pra tentar outra opção da lista.';
  statusEl.scrollIntoView({block:'nearest', behavior:'smooth'});
}
export function finishLyricsLoad(title, lyricsText, sourceLabelHtml){
  var statusEl = document.getElementById('lyricsSearchStatus');
  document.getElementById('rawLyrics').value = lyricsText.trim();
  if(!document.getElementById('songTitleInput').value.trim()){
    document.getElementById('songTitleInput').value = title;
    store.titleAutoFilled = true;
  }
  document.getElementById('lyricsSearchResults').innerHTML = '';
  var ta = document.getElementById('rawLyrics');
  var nLines = ta.value.split(/\r?\n/).filter(function(l){ return l.trim(); }).length;
  statusEl.innerHTML = '<b>Pronto:</b> a ' + sourceLabelHtml + ' (' + nLines + ' linhas) — está no campo abaixo. Revise e toque em <b>Dividir em slides</b>.';
  toast('Letra carregada. Revise e clique em "Dividir em slides".');
  setTimeout(function(){ try{ ta.scrollIntoView({block:'center', behavior:'smooth'}); }catch(e){} }, 80);
}
