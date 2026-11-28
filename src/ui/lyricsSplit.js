/* ui/lyricsSplit.js — Botões de dividir a letra, sugerir fundo e adicionar slide.
   Código da v51 (index.html, commit ea122ef), separado em módulos na Etapa 1. */
import { store } from '../core/store.js';
import { uid } from '../core/util.js';
import { toast } from './dom.js';
import { applyThemeToSong, songLyricsText } from './theme.js';
import { showView } from './nav.js';
import { renderSongBgControl, requireTitle } from './songEditor.js';
import { renderSlidesEditor } from './slidesEditor.js';
import { buildSlidesFromLyrics } from '../core/lyrics.js';
import { GOSPEL_2026 } from './suggestions.js';

export function currentPreset(){
  if(!store.editingSong || !store.editingSong.presetId) return null;
  return GOSPEL_2026.filter(function(p){ return p.id === store.editingSong.presetId; })[0] || null;
}
export function getSplitOptions(){
  var pr = currentPreset();
  return {
    perSlide: parseInt(document.getElementById('splitPerSlide').value, 10) || 2,
    dedupe: document.getElementById('splitDedupe').checked,
    chorusBg: pr && pr.sceneB ? {type:'scene', value:pr.sceneB} : null
  };
}

/* Instruções de topo da v51 (eventos e início), na ordem original. */
export function setupLyricsSplit(){
document.getElementById('btnSplitLyrics').addEventListener('click', function(){
  var raw = document.getElementById('rawLyrics').value;
  if(!raw.trim()) return;
  if(!requireTitle()) return;
  var opts = getSplitOptions();
  opts.noChorusFlag = true; opts.chorusBg = null;       /* v48: só separa */
  var slides = buildSlidesFromLyrics(raw, opts);
  if(!slides.length){ toast('Não encontrei versos nessa letra.'); return; }
  store.editingSong.slides = slides;
  store.selectedSlideIndices = new Set();
  if(store.editingSong.bgAuto === true){
    applyThemeToSong(store.editingSong, document.getElementById('songTitleInput').value, raw, false);
    renderSongBgControl();
  }
  renderSlidesEditor();
  toast(slides.length + ' slide(s) criado(s) com até ' + opts.perSlide + ' verso(s) cada — só separados, sem estilo. Use * ao redor de uma palavra pra destacar em script.');
});
document.getElementById('btnSongSuggestBg').addEventListener('click', function(){
  var raw = document.getElementById('rawLyrics').value;
  var sug = applyThemeToSong(store.editingSong, document.getElementById('songTitleInput').value || store.editingSong.title, raw.trim() ? raw : songLyricsText(store.editingSong), true);
  if(!sug){ toast('Nenhum tema reconhecido no título nem na letra — mantive o fundo atual.'); return; }
  renderSongBgControl();
  toast('Fundo sugerido: ' + sug.label + '. Pode trocar acima.');
});
document.getElementById('btnAddSlide').addEventListener('click', function(){
  store.editingSong.slides.push({ id: uid(), lines:[{text:'', style:'bold'}], bg:null, anim:null });
  renderSlidesEditor();
});
document.getElementById('btnCancelSong').addEventListener('click', function(){ showView('songs'); });
}
