/* ui/autoBuild.js — "Montar tudo sozinho": slides, tamanhos e fundo automáticos.
   Código da v51 (index.html, commit ea122ef), separado em módulos na Etapa 1. */
import { store } from '../core/store.js';
import { esc } from '../core/util.js';
import { toast } from './dom.js';
import { refreshGhost } from '../core/style.js';
import { applyThemeToSong, songLyricsText } from './theme.js';
import { scheduleSave } from '../storage/library.js';
import { confirmDialog } from './dialogs.js';
import { showView } from './nav.js';
import { renderSongsList } from './songsList.js';
import { renderSongBgControl, requireTitle } from './songEditor.js';
import { renderSlidesEditor } from './slidesEditor.js';
import { buildSlidesFromLyrics, normKey } from '../core/lyrics.js';
import { currentPreset, getSplitOptions } from './lyricsSplit.js';
import { refreshExportPickers, renderExportBgNote } from './exportView.js';
import { buildProgramFromSong } from '../core/program.js';
import { renderExportCueList } from './exportCues.js';
import { LAYOUT_STYLE, wordKey } from '../core/straightLayout.js';
import { clearExportResults } from '../export/results.js';

function completeAutomaticSong(title, lyricsText, source, opts){
  var clean = String(lyricsText || '').replace(/\r\n/g,'\n').trim();
  var lines = clean.split('\n').map(function(line){return line.trim();}).filter(function(line){return line.length > 0;});
  var keep = !!(opts && opts.keepSlides);      /* v50: usa os slides que a pessoa já montou/editou; o app só aplica por cima */
  if(!keep && lines.length < 3){
    document.getElementById('lyricsSearchStatus').textContent = 'A letra encontrada parece incompleta. Não salvei automaticamente.';
    return;
  }
  if(!keep) document.getElementById('rawLyrics').value = clean;
  /* v43: título digitado por você vale mais que o da fonte; vazio (ou preenchido pelo app antes) → usa o da música escolhida */
  var tInp = document.getElementById('songTitleInput');
  var typedTitle = tInp.value.trim();
  if(!typedTitle || store.titleAutoFilled){
    title = String(title || '').trim() || String((opts && opts.term) || '').trim() || 'Sem título';
    tInp.value = title; store.titleAutoFilled = true;
  } else {
    title = typedTitle;
  }
  tInp.classList.remove('needsTitle');
  store.editingSong.title = title;
  var nRefKeep = 0, bgKept = false;
  if(keep){
    /* v50: os slides ficam EXATAMENTE como a pessoa deixou (texto, divisão, ordem, versos apagados). Por cima, só o que ainda não foi decidido à mão. */
    nRefKeep = adoptAutoOnSlides(store.editingSong, document.getElementById('rawLyrics').value);
    if(!store.editingSong.ghostOn && !store.editingSong.ghostWord){ store.editingSong.ghostOn = true; store.editingSong.ghostAuto = true; }
    if(store.editingSong.ghostOn && store.editingSong.ghostAuto !== false) refreshGhost(store.editingSong);
    store.selectedSlideIndices = new Set();
    if(bgIsUntouched(store.editingSong)){ applyThemeToSong(store.editingSong, title, songLyricsText(store.editingSong) || clean, false); }
    else { bgKept = true; store.editingSong.bgNote = 'Mantive o fundo que você já tinha escolhido.'; }
    renderSongBgControl();
  } else {
    store.editingSong.bgAuto = true; store.editingSong.ghostOn = true; store.editingSong.ghostAuto = true;     /* v48: "Montar tudo sozinho" = o app decide tudo */
    refreshGhost(store.editingSong);
    store.editingSong.slides = buildSlidesFromLyrics(clean, getSplitOptions());
    store.selectedSlideIndices = new Set();
    applyThemeToSong(store.editingSong, title, clean, false); renderSongBgControl();
  }
  var nSized = autoSizesForSong(store.editingSong);
  var idx = store.state.songs.findIndex(function(song){ return song.id === store.editingSong.id; });
  if(idx >= 0) store.state.songs[idx] = store.editingSong; else store.state.songs.push(store.editingSong);
  scheduleSave();
  renderSongsList();
  renderSlidesEditor();
  refreshExportPickers();
  document.getElementById('exportSourcePick').value = store.editingSong.id;
  store.program = buildProgramFromSong(store.editingSong);
  renderExportCueList();
  clearExportResults();
  document.getElementById('lyricsSearchResults').innerHTML = '';
  document.getElementById('lyricsSearchStatus').textContent = 'Pronto! Música salva automaticamente com ' + store.editingSong.slides.length + ' slides (' + source + '). Confira a letra e a sequência antes de gerar os vídeos.' + (store.editingSong.bgNote ? ' ' + store.editingSong.bgNote : '');
  if(opts && opts.stay){
    var resEl = document.getElementById('lyricsSearchResults');
    resEl.innerHTML = '<div class="card stack"><b>Próximo passo</b>' +
      '<div class="row wrap"><button class="btn btn-primary" id="btnNextClaude" type="button">🤝 Copiar e abrir o Claude</button>' +
      '<button class="btn" id="btnNextExport" type="button">▶ Ir para Exportar</button></div>' +
      '<span class="statusLine" style="margin:0;">O Claude deixa fundo, velocidade e estilo de acordo com a música; ele pode te fazer 2–3 perguntas com opções. Depois é só copiar a resposta dele e voltar: o app confere sozinho (ou use <b>Colar e aplicar</b>).</span></div>';
    document.getElementById('btnNextClaude').addEventListener('click', function(){
      var box = document.getElementById('claudeBox'); box.open = true;
      document.getElementById('btnClaudeOpen').click();
      try{ box.scrollIntoView({block:'start', behavior:'smooth'}); }catch(e){}
    });
    document.getElementById('btnNextExport').addEventListener('click', function(){
      showView('export');
      document.getElementById('exportSourcePick').value = store.editingSong.id;
      renderExportBgNote();
    });
    document.getElementById('lyricsSearchStatus').textContent = keep
      ? 'Pronto! Usei os seus ' + store.editingSong.slides.length + ' slides de "' + title + '" — nada foi refeito (versos apagados continuam apagados). Por cima: ' + (nRefKeep ? 'refrão marcado em ' + nRefKeep + ' slide(s)' : 'nenhum refrão novo achado') + (nSized ? ', tamanhos das palavras do refrão (palpite do app; ⇕ limpa a linha)' : '') + '. ' + (store.editingSong.bgNote || '') + ' Música salva.'
      : 'Pronto! "' + title + '" montada com ' + store.editingSong.slides.length + ' slides (' + source + ') e salva.' + (store.editingSong.bgNote ? ' ' + store.editingSong.bgNote : '') + (nSized ? ' Tamanhos das palavras do refrão: palpite do app (⇕ limpa a linha).' : '');
    toast(keep ? 'Usei os seus slides e apliquei o resto por cima — ↶ Desfazer volta.' : 'Música montada e salva — ↶ Desfazer volta.');
    try{ resEl.scrollIntoView({block:'nearest', behavior:'smooth'}); }catch(e){}
    return;
  }
  showView('export');
  document.getElementById('exportSourcePick').value = store.editingSong.id;
  renderExportBgNote();
  toast('Música montada e salva. Confira e gere os vídeos.');
}
/* v48 — tamanhos de palavra no refrão (palpite do app, só quando "Montar tudo sozinho"): conectivos pequenos; no máximo UMA palavra grande por linha
   (palavra de tema, senão a mais longa); linha de 1–2 palavras não mexe. Padrão que ele já aprovou: palavra-chave maior, conectivos menores. */
var AUTO_SMALL_WORDS = ['de','da','do','das','dos','na','no','nas','nos','em','e','a','o','as','os','um','uma','que','com','por','pra','para','ao','aos','se','me','te','eu','tu','ele','ela','meu','teu','seu','minha','tua','sua','nem','mas','ou'];
var AUTO_THEME_WORDS = ['jesus','senhor','deus','cristo','rei','santo','espirito','gloria','amor','fe','paz','vida','luz','fogo','terra','ceu','cruz','graca','salvador','yeshua','yahweh','elohim','adonai','aleluia','hosana','louvor','adoracao'];
export function autoSizesForSlide(sl){
  var n = 0;
  if(!sl || sl.semLetra) return 0;
  (sl.lines || []).forEach(function(line){
    if(line.style === 'script' || (line.sz && Object.keys(line.sz).length)) return;
    var words = String(line.text || '').split(' ').filter(function(w){ return w.length > 0; });
    if(words.length < 3) return;
    var keys = words.map(function(w){ return wordKey(w); });
    var map = {}, big = null;
    keys.forEach(function(k){
      if(!k) return;
      if(AUTO_THEME_WORDS.indexOf(k) >= 0 && (big === null || k.length > big.length)) big = k;
    });
    if(big === null) keys.forEach(function(k){ if(k && k.length >= 5 && AUTO_SMALL_WORDS.indexOf(k) < 0 && (big === null || k.length > big.length)) big = k; });
    keys.forEach(function(k){
      if(!k) return;
      if(k === big) map[k] = LAYOUT_STYLE.bigMult;
      else if(AUTO_SMALL_WORDS.indexOf(k) >= 0) map[k] = LAYOUT_STYLE.smallMult;
    });
    if(Object.keys(map).length){ line.sz = map; n++; }
  });
  return n;
}
/* "Montar tudo sozinho": tamanhos por palavra SÓ no refrão (nos outros slides ficam todos iguais; à mão dá em qualquer um) */
export function autoSizesForSong(song){
  var n = 0;
  (song.slides || []).forEach(function(sl){ if(sl.refrao) n += autoSizesForSlide(sl); });
  return n;
}
/* v48 — a letra chega CRUA (da busca): só preenche o campo da letra e o título; nada é dividido nem salvo sozinho */
export function completeRawLyrics(title, lyricsText, source, opts){
  var clean = String(lyricsText || '').replace(/\r\n/g,'\n').trim();
  var nl = clean.split('\n').map(function(l){ return l.trim(); }).filter(function(l){ return l.length > 0; }).length;
  if(nl < 3){
    document.getElementById('lyricsSearchStatus').textContent = 'A letra encontrada parece incompleta.';
    return;
  }
  document.getElementById('rawLyrics').value = clean;
  var tInp = document.getElementById('songTitleInput');
  if(!tInp.value.trim() || store.titleAutoFilled){
    title = String(title || '').trim() || String((opts && opts.term) || '').trim() || 'Sem título';
    tInp.value = title; store.titleAutoFilled = true;
  } else title = tInp.value.trim();
  tInp.classList.remove('needsTitle');
  store.editingSong.title = title;
  var resEl = document.getElementById('lyricsSearchResults');
  resEl.innerHTML = '<div class="card stack"><b>Letra pronta (' + nl + ' linhas · ' + esc(source || 'busca') + ')</b>' +
    '<div class="row wrap"><button class="btn btn-primary" id="btnRawAuto" type="button">⚡ Montar tudo sozinho</button>' +
    '<button class="btn" id="btnRawSplit" type="button">Dividir em slides</button>' +
    '<button class="btn" id="btnRawClaude" type="button">🤝 Copiar e abrir o Claude</button></div>' +
    '<span class="statusLine" style="margin:0;">A letra veio crua, sem nada aplicado. <b>Montar tudo sozinho</b>: o app decide tudo. <b>Dividir em slides</b>: só separa os versos e você edita à mão. <b>Copiar e abrir o Claude</b>: o Claude decide e você cola a resposta.</span></div>';
  document.getElementById('btnRawAuto').addEventListener('click', function(){ document.getElementById('btnAutoBuild').click(); });
  document.getElementById('btnRawSplit').addEventListener('click', function(){ document.getElementById('btnSplitLyrics').click(); });
  document.getElementById('btnRawClaude').addEventListener('click', function(){
    var box = document.getElementById('claudeBox'); box.open = true;
    document.getElementById('btnClaudeOpen').click();
    try{ box.scrollIntoView({block:'start', behavior:'smooth'}); }catch(e){}
  });
  document.getElementById('lyricsSearchStatus').textContent = 'Letra de "' + title + '" pronta no campo abaixo (crua). Escolha como seguir.';
  toast('Letra carregada, crua.');
  try{ resEl.scrollIntoView({block:'nearest', behavior:'smooth'}); }catch(e){}
}
/* v50 — ⚡ USA os slides que a pessoa já fez. Antes, ele sempre refazia tudo pela letra do campo e os versos apagados voltavam.
   Regra: tem slide com texto e (campo da letra vazio OU os slides parecem ser dessa letra) → usa os slides e aplica por cima só o que ainda não foi decidido à mão
   (refrão por trecho repetido, fundo pelo tema se ainda é o padrão, palavra desfocada, tamanhos do refrão — linhas com tamanho/destaque à mão ficam como estão).
   Os slides não parecem ser da letra do campo (outra música) → pergunta antes de refazer. Saída de emergência: ↻ Refazer do zero. */
export function slidesHaveWork(song){
  return !!(song && (song.slides || []).some(function(sl){ return !sl.semLetra && (sl.lines || []).some(function(l){ return normKey(l.text); }); }));
}
export function slidesMatchLyrics(song, raw){
  var rawN = normKey(raw), tot = 0, hit = 0;
  (song.slides || []).forEach(function(sl){
    if(sl.semLetra) return;
    (sl.lines || []).forEach(function(l){ var k = normKey(l.text); if(!k) return; tot++; if(rawN.indexOf(k) >= 0) hit++; });
  });
  return tot > 0 && hit / tot >= 0.5;
}
export function bgIsUntouched(song){
  var b = song && song.defaultBg;
  if(!b || (song && song.bgAuto === true)) return true;
  return b.type === 'color' && String(b.value).toUpperCase() === '#0B0C10';       /* o fundo com que a música nasce crua */
}
function countOccurrences(hay, needle){
  if(!needle) return 0;
  var n = 0, i = 0;
  while((i = hay.indexOf(needle, i)) >= 0){ n++; i += needle.length; }
  return n;
}
/* marca como refrão (estilo energia + tamanhos + fundo B do preset) os slides cujo texto se repete na letra; respeita quem já tem estilo escolhido à mão */
export function adoptAutoOnSlides(song, rawText){
  var rawN = normKey(rawText || ''), pr = currentPreset(), n = 0;
  var chorusBg = pr && pr.sceneB ? {type:'scene', value: pr.sceneB} : null;
  (song.slides || []).forEach(function(sl){
    if(sl.semLetra || sl.refrao || sl.mood) return;
    var txt = normKey((sl.lines || []).map(function(l){ return l.text; }).join(' '));
    if(!txt) return;
    var repeated = sl.rep > 1 || (rawN && txt.length >= 14 && countOccurrences(rawN, txt) >= 2);
    if(!repeated) return;
    sl.refrao = true; n++;
    if(chorusBg && !sl.bg) sl.bg = JSON.parse(JSON.stringify(chorusBg));
  });
  return n;
}
/* o ⚡ salva a música na biblioteca (pra "Ir para Exportar" funcionar); se você desfaz/refaz depois, a cópia salva acompanha — assim o Exportar nunca fica com a versão que você desfez */
store.autoSavedIds = new Set();
export function autoSaveLive(){
  if(!store.editingSong || !store.autoSavedIds.has(store.editingSong.id)) return;
  var idx = store.state.songs.findIndex(function(sg){ return sg.id === store.editingSong.id; });
  if(idx < 0) return;
  store.state.songs[idx] = JSON.parse(JSON.stringify(store.editingSong));
  scheduleSave();
  renderSongsList();
  refreshExportPickers();
  store.program = buildProgramFromSong(store.state.songs[idx]);
  renderExportCueList();
  clearExportResults();
}

/* Instruções de topo da v51 (eventos e início), na ordem original. */
export function setupAutoBuild(){
document.getElementById('btnAutoBuild').addEventListener('click', async function(){
  var raw = document.getElementById('rawLyrics').value;
  var work = slidesHaveWork(store.editingSong);
  if(!work && !raw.trim()){ toast('Falta a letra: busque a música ou cole a letra primeiro.'); return; }
  if(!requireTitle()) return;
  var keep = work && (!raw.trim() || slidesMatchLyrics(store.editingSong, raw));
  if(work && !keep){
    var okRef = await confirmDialog('Montar tudo sozinho de novo?', 'Os slides que estão na música não parecem ser desta letra do campo. Se continuar, eles são refeitos a partir da letra e o que você ajustou à mão (divisão, estilos, tamanhos, fundos) é substituído pela escolha do app. O botão ↶ Desfazer volta.');
    if(!okRef) return;
  }
  store.autoSavedIds.add(store.editingSong.id);
  completeAutomaticSong(document.getElementById('songTitleInput').value.trim(), raw, keep ? 'seus slides' : 'letra do campo', { stay: true, term: '', keepSlides: keep });
});
document.getElementById('btnAutoRebuild').addEventListener('click', async function(){
  var raw = document.getElementById('rawLyrics').value;
  if(!raw.trim()){ toast('Falta a letra no campo: cole ou busque a letra para refazer do zero.'); return; }
  if(!requireTitle()) return;
  if(slidesHaveWork(store.editingSong)){
    var okRef = await confirmDialog('Refazer do zero?', 'Os slides atuais são jogados fora e refeitos a partir da letra do campo; o que você apagou volta e o que você ajustou à mão (divisão, estilos, tamanhos, fundos) é substituído pela escolha do app. O botão ↶ Desfazer volta.');
    if(!okRef) return;
  }
  store.autoSavedIds.add(store.editingSong.id);
  completeAutomaticSong(document.getElementById('songTitleInput').value.trim(), raw, 'letra do campo', { stay: true, term: '', keepSlides: false });
});
}
