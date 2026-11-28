/* ui/suggestions.js — Sugestões de músicas prontas.
   Código da v51 (index.html, commit ea122ef), separado em módulos na Etapa 1. */
import { store } from '../core/store.js';
import { esc, uid } from '../core/util.js';
import { toast } from './dom.js';
import { SCENES_BY_KEY } from '../core/scenes.js';
import { sceneThumb } from './sceneThumbs.js';
import { suggestGhostWord } from '../core/style.js';
import { scheduleSave } from '../storage/library.js';
import { renderSongsList } from './songsList.js';
import { openSongEditor, refreshStyleSelects, renderSongBgControl } from './songEditor.js';
import { tryFetchLyricsLrclib } from '../integrations/lyrics/sources.js';
import { cleanTitleForLyricsLookup, tryFetchLyrics, tryFetchLyricsVagalume } from '../integrations/lyrics/apply.js';
import { buildSlidesFromLyrics } from '../core/lyrics.js';
import { refreshExportPickers } from './exportView.js';

/* =========================================================================
   SUGESTÕES — gospel mais tocadas de 2026
   Fonte: ranking "mais tocadas de gospel" do Letras.mus.br (2026) nas 15 primeiras
   posições, mais 4 faixas dos charts gospel da Billboard Brasil / Deezer.
   Não há letras aqui: elas são buscadas na hora (ou coladas por você).
   Fundo/fonte/animação são sugestões pelo tema geral — tudo pode ser trocado.
   ========================================================================= */
export var GOSPEL_2026 = [
  {id:'ah-jesus',      title:'Ah, Jesus / Coração Igual ao Teu', artist:'Julliany Souza',   tema:'intimidade e entrega',        scene:'amanhecer_a3', sceneB:'amanhecer_b3', anim:'fade',    bold:'oswald',  script:'sacramento', color:'#fff6e5'},
  {id:'porque-ele-vive', title:'Porque Ele Vive (Harpa 545)',    artist:'Harpa Cristã',     tema:'esperança na ressurreição',   scene:'amanhecer_a3', sceneB:'amanhecer_b3', anim:'fade',    bold:'alfaslab',script:'greatvibes', color:'#fff6e5'},
  {id:'alma-abatida',  title:'A Alma Abatida (Harpa 193)',       artist:'Harpa Cristã',     tema:'consolo e esperança',         scene:'agua_lago',    sceneB:'amanhecer_a3', anim:'fade',    bold:'alfaslab',script:'alexbrush',  color:'#fff6e5'},
  {id:'o-escudo',      title:'O Escudo',                         artist:'Voz da Verdade',   tema:'proteção e refúgio',          scene:'estrelas_b3',  sceneB:'estrelas_a3',  anim:'word',    bold:'archivo', script:'yellowtail', color:'#f4f8ff'},
  {id:'gratidao',      title:'Gratidão',                         artist:'FHOP Music',       tema:'gratidão',                    scene:'amanhecer_b3', sceneB:'amanhecer_a3', anim:'fade',    bold:'bebas',   script:'dancing',    color:'#fff6e5'},
  {id:'com-muito-louvor', title:'Com Muito Louvor',              artist:'Cassiane',         tema:'louvor e celebração',         scene:'fogo_a3',      sceneB:'fogo_b3',      anim:'word',    bold:'anton',   script:'pacifico',   color:'#fff1d6'},
  {id:'deserto',       title:'Deserto',                          artist:'Arianne',          tema:'prova e perseverança',        scene:'fogo_b3',      sceneB:'amanhecer_a3', anim:'slideup', bold:'passion', script:'sacramento', color:'#ffe9c9'},
  {id:'se-eu-nao-te-ouvir', title:'Se Eu Não Te Ouvir',          artist:'Sarah Farias',     tema:'dependência de Deus',         scene:'agua_lago',    sceneB:'agua_fundo',   anim:'fade',    bold:'oswald',  script:'alexbrush',  color:'#ffffff'},
  {id:'fidelidade',    title:'Fidelidade',                       artist:'Danielle Cristina',tema:'fidelidade de Deus',          scene:'estrelas_b3',  sceneB:'estrelas_a3',  anim:'fade',    bold:'bebas',   script:'dancing',    color:'#f4f8ff'},
  {id:'palavras',      title:'Palavras',                         artist:'Lauriete',         tema:'sugestão genérica',           scene:'amanhecer_b3', sceneB:'amanhecer_a3', anim:'fade',    bold:'oswald',  script:'greatvibes', color:'#fff6e5'},
  {id:'eu-so-quero-adorar', title:'Eu Só Quero Adorar',          artist:'Gerson Rufino',    tema:'adoração',                    scene:'agua_fundo',   sceneB:'estrelas_a3',  anim:'fade',    bold:'bebas',   script:'greatvibes', color:'#ffffff'},
  {id:'bondade-de-deus', title:'Bondade de Deus',                artist:'Isaias Saad',      tema:'gratidão pela bondade de Deus', scene:'agua_lago',  sceneB:'amanhecer_a3', anim:'fade',    bold:'bebas',   script:'alexbrush',  color:'#fffaf0'},
  {id:'consagracao',   title:'Consagração',                      artist:'Aline Barros',     tema:'entrega e consagração',       scene:'fogo_b3',      sceneB:'fogo_a3',      anim:'fade',    bold:'oswald',  script:'greatvibes', color:'#ffe9c9'},
  {id:'sublime',       title:'Sublime',                          artist:'FHOP Music',       tema:'majestade',                   scene:'estrelas_a3',  sceneB:'amanhecer_b3', anim:'slideup', bold:'archivo', script:'alexbrush',  color:'#f4f8ff'},
  {id:'santo-pra-sempre', title:'Santo pra Sempre',              artist:'Gabriel Guedes',   tema:'santidade e eternidade',      scene:'estrelas_a3',  sceneB:'estrelas_b3',  anim:'slideup', bold:'archivo', script:'alexbrush',  color:'#f4f8ff'},
  {id:'tu-es-aguas',   title:'Tu És / Águas Purificadoras',      artist:'FHOP Music',       tema:'adoração e purificação',      scene:'agua_fundo', sceneB:'agua_lago',   anim:'slideup', bold:'oswald',  script:'greatvibes', color:'#ffffff'},
  {id:'e-ele',         title:'É Ele',                            artist:'Drops Ina',        tema:'sugestão genérica',           scene:'amanhecer_a3', sceneB:'fogo_a3',      anim:'word',    bold:'archivo', script:'yellowtail', color:'#fff6e5'},
  {id:'quem-e-esse',   title:'Quem é Esse?',                     artist:'Julliany Souza',   tema:'adoração a Jesus',            scene:'agua_mar',     sceneB:'agua_fundo',   anim:'word',    bold:'archivo', script:'yellowtail', color:'#ffffff'},
  {id:'unico',         title:'Único',                            artist:'Fernandinho',      tema:'adoração',                    scene:'amanhecer_b3', sceneB:'estrelas_a3',  anim:'fade',    bold:'bebas',   script:'alexbrush',  color:'#fff6e5'}
];
function sceneBgOf(key){ return key ? {type:'scene', value:key} : null; }
function songForPreset(p){ return store.state.songs.filter(function(sg){ return sg.presetId === p.id; })[0] || null; }
function withTimeout(promise, ms){
  return Promise.race([promise, new Promise(function(_, rej){ setTimeout(function(){ rej(new Error('tempo esgotado')); }, ms); })]);
}
function lyricsCandidates(title){
  var out = [];
  function add(t){ t = String(t || '').trim(); if(t && out.indexOf(t) < 0) out.push(t); }
  add(title);
  String(title).split(/\s*\/\s*/).forEach(add);
  add(cleanTitleForLyricsLookup(title));
  return out.slice(0, 4);
}
async function fetchLyricsForPreset(p){
  var cands = lyricsCandidates(p.title);
  for(var i = 0; i < cands.length; i++){
    try{
      var l = await withTimeout(tryFetchLyrics(p.artist, cands[i]), 15000);
      if(l && l.trim().split('\n').length >= 3) return l;
    }catch(e){ /* tenta o próximo */ }
  }
  for(var k = 0; k < cands.length; k++){
    try{
      var lr = await withTimeout(tryFetchLyricsLrclib(p.artist, cands[k]), 15000);
      if(lr) return lr;
    }catch(e){ /* tenta o próximo */ }
  }
  var key = (store.state.vagalumeApiKey || '').trim();
  if(key){
    for(var j = 0; j < cands.length; j++){
      try{
        var v = await withTimeout(tryFetchLyricsVagalume(p.artist, cands[j], key), 15000);
        if(v && v.text) return v.text;
      }catch(e){ /* tenta o próximo */ }
    }
  }
  return null;
}
function applyPresetStyle(song, p){
  song.presetId = p.id;
  song.defaultBg = sceneBgOf(p.scene) || song.defaultBg;
  song.defaultAnim = p.anim; song.defaultBoldFont = p.bold; song.defaultScriptFont = p.script; song.defaultTextColor = p.color;
  song.bgSpeed = p.vel || 'slow';
}
function createSongFromPreset(p, lyricsText){
  var song = { id: uid(), title: p.title, createdAt: Date.now(), defaultBg:{type:'color', value:'#0B0C10'},
    defaultAnim:'fade', defaultBoldFont:'anton', defaultScriptFont:'alexbrush', ghostOn: true, ghostAuto: true, ghostWord: suggestGhostWord(p.title), slides: [] };
  applyPresetStyle(song, p);
  song.slides = buildSlidesFromLyrics(lyricsText, {perSlide:2, dedupe:true, chorusBg: sceneBgOf(p.sceneB)});
  return song;
}
function openEditorForPreset(p){
  openSongEditor(null);
  store.editingSong.title = p.title;
  applyPresetStyle(store.editingSong, p);
  document.getElementById('songTitleInput').value = p.title;
  refreshStyleSelects();
  renderSongBgControl();
  document.getElementById('lyricsSearchQuery').value = (p.artist + ' ' + p.title).replace(/\s*\([^)]*\)/g, '').trim();
  document.getElementById('lyricsSearchStatus').innerHTML = 'Não achei a letra de "' + esc(p.title) + '" automaticamente. ' +
    '<a href="https://www.google.com/search?q=' + encodeURIComponent(p.artist + ' ' + p.title + ' letra') + '" target="_blank" rel="noopener" style="color:var(--gold);">Buscar no Google ↗</a>, cole a letra abaixo e toque em "Dividir em slides" — o estilo sugerido já está aplicado.';
}
export function renderSugList(){
  var wrap = document.getElementById('sugList');
  if(!wrap) return;
  wrap.innerHTML = GOSPEL_2026.map(function(p, i){
    var done = songForPreset(p);
    var th = sceneThumb(p.scene);
    return '<div class="sugItem">' +
      (th ? '<img class="sugThumb" src="' + th + '" alt="">' : '') +
      '<div class="meta"><b>' + (i + 1) + '. ' + esc(p.title) + '</b>' +
      '<span>' + esc(p.artist) + ' · ' + esc(p.tema) + ' · fundo: ' + esc((SCENES_BY_KEY[p.scene] || {}).label || '') + '</span></div>' +
      (done ? '<span class="sugDone">✓ na biblioteca</span><button class="btn sugEdit" data-i="' + i + '">Editar</button>'
            : '<button class="btn sugBuild" data-i="' + i + '">⚡ Montar</button>') +
    '</div>';
  }).join('');
  wrap.querySelectorAll('.sugBuild').forEach(function(btn){
    btn.addEventListener('click', function(){ buildOneSuggestion(GOSPEL_2026[parseInt(btn.dataset.i, 10)], btn); });
  });
  wrap.querySelectorAll('.sugEdit').forEach(function(btn){
    btn.addEventListener('click', function(){
      var sg = songForPreset(GOSPEL_2026[parseInt(btn.dataset.i, 10)]);
      if(sg) openSongEditor(sg);
    });
  });
}
var sugBusy = false;
async function buildOneSuggestion(p, btn){
  if(sugBusy) return;
  sugBusy = true;
  if(btn){ btn.disabled = true; btn.textContent = 'Buscando letra…'; }
  var lyrics = await fetchLyricsForPreset(p);
  sugBusy = false;
  if(!lyrics){ openEditorForPreset(p); toast('Letra não encontrada sozinha — cole abaixo.'); return; }
  var song = createSongFromPreset(p, lyrics);
  if(!song.slides.length){ openEditorForPreset(p); toast('A letra veio vazia — cole abaixo.'); return; }
  store.state.songs.push(song);
  scheduleSave();
  renderSongsList();
  refreshExportPickers();
  toast('"' + p.title + '" montada com ' + song.slides.length + ' slides.');
}

/* Instruções de topo da v51 (eventos e início), na ordem original. */
export function setupSuggestions(){
document.getElementById('btnBuildAllSug').addEventListener('click', async function(){
  if(sugBusy) return;
  var statusEl = document.getElementById('sugStatus');
  var todo = GOSPEL_2026.filter(function(p){ return !songForPreset(p); });
  if(!todo.length){ statusEl.textContent = 'Todas já estão na biblioteca.'; return; }
  sugBusy = true;
  var btn = document.getElementById('btnBuildAllSug');
  btn.disabled = true;
  var okCount = 0, failed = [];
  for(var i = 0; i < todo.length; i++){
    var p = todo[i];
    statusEl.textContent = 'Montando ' + (i + 1) + ' de ' + todo.length + ': ' + p.title + '…';
    var lyrics = await fetchLyricsForPreset(p);
    var song = lyrics ? createSongFromPreset(p, lyrics) : null;
    if(song && song.slides.length){
      store.state.songs.push(song); okCount++;
      scheduleSave(); renderSongsList(); refreshExportPickers();
    } else { failed.push(p.title); }
  }
  sugBusy = false;
  btn.disabled = false;
  statusEl.textContent = okCount + ' montada(s).' + (failed.length ? ' Sem letra automática (use o botão ⚡ Montar de cada uma para colar a letra): ' + failed.join('; ') + '.' : '');
});
}
