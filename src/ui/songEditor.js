/* ui/songEditor.js — Editor da música: abertura, estilo, fundo e velocidade.
   Código da v51 (index.html, commit ea122ef), separado em módulos na Etapa 1. */
import { store } from '../core/store.js';
import { esc, pickRandom, uid } from '../core/util.js';
import { toast } from './dom.js';
import { BOLD_FONTS, SCRIPT_FONTS } from '../core/fonts.js';
import { SPEED_LEVELS } from '../core/scenes.js';
import { refreshGhost, sceneIsLight } from '../core/style.js';
import { showView } from './nav.js';
import { renderBgControl } from './bgControl.js';
import { renderSlidesEditor } from './slidesEditor.js';
import { prevRefreshOpen, prevReset } from './preview.js';
import { lsReset } from '../integrations/lyrics/search.js';
import { undoReset } from './undo.js';
import { MN_STYLE } from '../core/straightLayout.js';

/* =========================================================================
   SONG EDITOR
   ========================================================================= */
store.editingSong = null;
store.selectedSlideIndices = new Set();
export var ANIM_OPTIONS = ['fade','slideup','typewriter','word','zoom','foco','impacto','esquerda','letras'];
var ANIM_LABELS = { fade:'Fade (surgir suave)', slideup:'Deslizar de baixo', typewriter:'Máquina de escrever', word:'Palavra por palavra',
  zoom:'Zoom (cresce e aparece)', foco:'Foco (do borrado ao nítido)', impacto:'Impacto (chega grande e bate)', esquerda:'Deslizar da esquerda', letras:'Letra por letra (surgindo)' };
/* v48 — efeitos de letra (opcionais; o padrão é nenhum, como sempre foi) */
export var FX_LIST = [
  {key:'nenhum', label:'Normal (sem efeito)'},
  {key:'contorno', label:'Contorno escuro (lê bem em qualquer fundo)'},
  {key:'neon', label:'Neon (brilho na cor do texto)'},
  {key:'dourado', label:'Dourado metálico'},
  {key:'relevo', label:'Relevo 3D (sombra projetada)'},
  {key:'vazado', label:'Vazado (só o contorno)'}
];
var REVEAL_LIST = [
  {key:'palavra', label:'Uma palavra de cada vez'},
  {key:'linha', label:'Uma linha de cada vez'},
  {key:'tudo', label:'Tudo de uma vez'}
];
export function slideAnimOptionsHtml(){ return '<option value="">Igual à música</option>' + ANIM_OPTIONS.map(function(k){ return '<option value="' + k + '">' + esc(ANIM_LABELS[k]) + '</option>'; }).join(''); }
export function slideFxOptionsHtml(){ return '<option value="">Igual à música</option>' + FX_LIST.map(function(f){ return '<option value="' + f.key + '">' + esc(f.label) + '</option>'; }).join(''); }
export function slideRevealOptionsHtml(){ return '<option value="">Igual à música</option>' + REVEAL_LIST.map(function(f){ return '<option value="' + f.key + '">' + esc(f.label) + '</option>'; }).join(''); }
export function openSongEditor(song){
  store.editingSong = song
    ? JSON.parse(JSON.stringify(song))
    : { id: uid(), title:'', createdAt: Date.now(), defaultBg: { type:'color', value:'#0B0C10' }, bgAuto: false, bgNote: '', ghostOn: false, ghostAuto: false, ghostWord: '',   /* v48: nasce CRUA — o ⚡ Montar tudo sozinho é que liga fundo por tema, palavra desfocada etc. */
        defaultAnim: MN_STYLE.anim, bgSpeed: 'slow',
        defaultBoldFont: MN_STYLE.bold,
        defaultScriptFont: MN_STYLE.script,
        defaultTextColor: MN_STYLE.color, layoutMode: MN_STYLE.layout,
        slides:[] };
  if(store.editingSong.createdAt == null) store.editingSong.createdAt = Date.now();
  store.selectedSlideIndices = new Set();

  document.getElementById('songEditorTitle').textContent = song ? 'Editar música' : 'Nova música';
  document.getElementById('songTitleInput').value = store.editingSong.title || '';
  store.titleAutoFilled = false;
  document.getElementById('songTitleInput').classList.remove('needsTitle');
  document.getElementById('rawLyrics').value = '';
  document.getElementById('personalizarBox').style.display = 'none';
  document.getElementById('claudeStatus').textContent = '';
  document.getElementById('claudeReply').value = '';
  document.getElementById('claudeUrlInput').value = store.state.claudeUrl || '';
  document.getElementById('claudeFound').style.display = 'none';
  store.claudeWait = null; store.claudeSeen = '';
  document.getElementById('claudeRequestText').style.display = 'none';
  document.getElementById('btnClaudeUndo').style.display = 'none';
  store.claudeUndoSnapshot = null;
  document.getElementById('vagalumeKeyBox').style.display = 'none';
  document.getElementById('vagalumeApiKeyInput').value = store.state.vagalumeApiKey || '';
  lsReset();
  document.getElementById('lyricsSearchStatus').textContent = '';
  refreshStyleSelects();
  renderSongBgControl();
  renderSlidesEditor();
  undoReset();          /* v46: histórico do ↶ Desfazer começa vazio a cada música aberta */
  prevReset();          /* v48: prévias começam fechadas */
  store.autoSavedIds = new Set();
  showView('songEditor');
}
export function refreshStyleSelects(){
  populateFontSelect(document.getElementById('songBoldFontSelect'), BOLD_FONTS, store.editingSong.defaultBoldFont || MN_STYLE.bold);
  populateFontSelect(document.getElementById('songScriptFontSelect'), SCRIPT_FONTS, store.editingSong.defaultScriptFont || MN_STYLE.script);
  var animSel = document.getElementById('songAnimSelect');
  animSel.innerHTML = ANIM_OPTIONS.map(function(k){ return '<option value="' + k + '">' + esc(ANIM_LABELS[k]) + '</option>'; }).join('');
  animSel.value = store.editingSong.defaultAnim || MN_STYLE.anim;
  var fxSel = document.getElementById('songFxSelect');
  fxSel.innerHTML = FX_LIST.map(function(f){ return '<option value="' + f.key + '">' + esc(f.label) + '</option>'; }).join('');
  fxSel.value = store.editingSong.defaultFx || 'nenhum';
  document.getElementById('songRevealSelect').value = store.editingSong.defaultReveal || '';
  var scSel = document.getElementById('songScaleSelect'), scCur = store.editingSong.defaultScale ? String(store.editingSong.defaultScale) : '';
  if(scCur && !Array.prototype.some.call(scSel.options, function(o){ return o.value === scCur; })){ var scX = document.createElement('option'); scX.value = scCur; scX.textContent = Math.round(store.editingSong.defaultScale * 100) + '% (definido pelo Claude)'; scSel.appendChild(scX); }
  scSel.value = scCur;
  document.getElementById('songTextColorInput').value = store.editingSong.defaultTextColor || MN_STYLE.color;
  document.getElementById('songLayoutSelect').value = store.editingSong.layoutMode === 'solto' ? 'solto' : 'reto';
}
function populateFontSelect(selectEl, list, selectedKey){
  selectEl.innerHTML = list.map(function(f){
    return '<option value="'+f.key+'" style="font-family:'+f.css.replace(/"/g,'&quot;')+';">'+esc(f.label)+'</option>';
  }).join('');
  selectEl.value = selectedKey;
}
export function renderSongBgControl(){
  renderBgControl(document.getElementById('songBgControl'), store.editingSong.defaultBg, function(newBg){
    store.editingSong.defaultBg = newBg;
    store.editingSong.bgAuto = false; store.editingSong.bgNote = '';
    renderSongBgControl();
  });
  var bn = document.getElementById('songBgNote');
  if(bn) bn.textContent = (store.editingSong.bgNote ? ('🎨 ' + store.editingSong.bgNote + ' Pode trocar acima.') : '') +
    (sceneIsLight(store.editingSong.defaultBg) ? ' ☀ Fundo claro: a letra creme troca sozinha para escura (escolha outra cor em "Fonte e efeito" para fixar).' : '');
  renderSongSpeedControl();
  renderSongGhostControl();
}
function renderSongGhostControl(){
  var on = document.getElementById('songGhostOn'), inp = document.getElementById('songGhostWord'), hint = document.getElementById('songGhostHint');
  if(!on || !inp || !store.editingSong) return;
  on.checked = !!store.editingSong.ghostOn;
  if(document.activeElement !== inp) inp.value = store.editingSong.ghostWord || '';
  inp.disabled = !store.editingSong.ghostOn;
  hint.textContent = store.editingSong.ghostOn
    ? (store.editingSong.ghostWord ? 'Aparece enorme, bem desfocada e apagada atrás da letra (sugerida pelo título). Troque a palavra ou apague para não usar.' : 'Escreva a palavra (ex.: JESUS) ou toque em ↺ para sugerir pelo título.')
    : 'Desligada: o fundo fica só com a textura.';
}
/* v43: título obrigatório quando a letra é escrita/colada (ele vira o nome da pasta dos vídeos) */
export function requireTitle(){
  var inp = document.getElementById('songTitleInput');
  if(inp.value.trim()){ inp.classList.remove('needsTitle'); return true; }
  inp.classList.add('needsTitle');
  toast('Digite o título da música primeiro — ele vira o nome da pasta dos vídeos.');
  try{ inp.scrollIntoView({block:'center', behavior:'smooth'}); inp.focus(); }catch(e){}
  return false;
}
function renderSongSpeedControl(){
  var wrap = document.getElementById('songSpeedControl');
  if(!wrap || !store.editingSong) return;
  wrap.innerHTML = '';
  var cur = store.editingSong.bgSpeed || 'slow';
  ['slow','mid','fast'].forEach(function(k){
    var lv = SPEED_LEVELS[k];
    var b = document.createElement('button');
    b.type = 'button';
    b.className = 'segBtn' + (cur === k ? ' active' : '');
    b.textContent = lv.label + ' (' + lv.loops + (lv.loops === 1 ? ' volta' : ' voltas') + ')';
    b.addEventListener('click', function(){ store.editingSong.bgSpeed = k; renderSongSpeedControl(); });
    wrap.appendChild(b);
  });
  var isScene = store.editingSong.defaultBg && store.editingSong.defaultBg.type === 'scene';
  document.getElementById('songSpeedHint').textContent = isScene
    ? 'Vale para o fundo animado, por slide de 16 s. Dá pra trocar num slide só no ⚙ dele (ex.: refrão mais rápido).'
    : 'A velocidade só vale para cenas animadas.';
}
export function swapSelection(a, b){
  var hasA = store.selectedSlideIndices.has(a), hasB = store.selectedSlideIndices.has(b);
  store.selectedSlideIndices.delete(a); store.selectedSlideIndices.delete(b);
  if(hasB) store.selectedSlideIndices.add(a);
  if(hasA) store.selectedSlideIndices.add(b);
}
export function removeSelectionIndex(removedIdx){
  var updated = new Set();
  store.selectedSlideIndices.forEach(function(i){
    if(i === removedIdx) return;
    updated.add(i > removedIdx ? i-1 : i);
  });
  store.selectedSlideIndices = updated;
}

/* Instruções de topo da v51 (eventos e início), na ordem original. */
export function setupSongEditor(){
document.getElementById('btnTogglePersonalizar').addEventListener('click', function(){
  var box = document.getElementById('personalizarBox');
  box.style.display = box.style.display === 'none' ? 'flex' : 'none';
});
document.getElementById('btnMeiaNoite').addEventListener('click', function(){
  store.editingSong.defaultBoldFont = MN_STYLE.bold; store.editingSong.defaultScriptFont = MN_STYLE.script;
  store.editingSong.defaultTextColor = MN_STYLE.color; store.editingSong.defaultAnim = MN_STYLE.anim; store.editingSong.layoutMode = MN_STYLE.layout;
  delete store.editingSong.defaultFx; delete store.editingSong.defaultReveal;
  refreshStyleSelects();
  toast('Estilo Meia Noite aplicado (fonte, cor, animação e desenho). Salve a música.');
});
document.getElementById('songLayoutSelect').addEventListener('change', function(e){
  store.editingSong.layoutMode = e.target.value === 'solto' ? 'solto' : 'reto';
});
document.getElementById('btnRerollStyle').addEventListener('click', function(){
  store.editingSong.defaultAnim = pickRandom(ANIM_OPTIONS);
  store.editingSong.defaultBoldFont = pickRandom(BOLD_FONTS).key;
  store.editingSong.defaultScriptFont = pickRandom(SCRIPT_FONTS).key;
  refreshStyleSelects();
  toast('Nova combinação sorteada.');
});
document.getElementById('songBoldFontSelect').addEventListener('change', function(e){
  store.editingSong.defaultBoldFont = e.target.value;
});
document.getElementById('songScriptFontSelect').addEventListener('change', function(e){
  store.editingSong.defaultScriptFont = e.target.value;
});
document.getElementById('songAnimSelect').addEventListener('change', function(e){
  store.editingSong.defaultAnim = e.target.value;
  if(typeof prevRefreshOpen === 'function') prevRefreshOpen(120);
});
document.getElementById('songFxSelect').addEventListener('change', function(e){
  store.editingSong.defaultFx = (e.target.value && e.target.value !== 'nenhum') ? e.target.value : null;
  if(typeof prevRefreshOpen === 'function') prevRefreshOpen(120);
});
document.getElementById('songRevealSelect').addEventListener('change', function(e){
  store.editingSong.defaultReveal = e.target.value || null;
  if(typeof prevRefreshOpen === 'function') prevRefreshOpen(120);
});
document.getElementById('songScaleSelect').addEventListener('change', function(e){
  store.editingSong.defaultScale = e.target.value ? parseFloat(e.target.value) : null;
  if(typeof prevRefreshOpen === 'function') prevRefreshOpen(120);
});
document.getElementById('songTextColorInput').addEventListener('input', function(e){
  store.editingSong.defaultTextColor = e.target.value;
});
document.getElementById('songGhostOn').addEventListener('change', function(e){
  store.editingSong.ghostOn = e.target.checked;
  if(store.editingSong.ghostOn && !store.editingSong.ghostWord){ store.editingSong.ghostAuto = true; store.editingSong.title = document.getElementById('songTitleInput').value.trim(); refreshGhost(store.editingSong); }
  renderSongGhostControl();
});
document.getElementById('songGhostWord').addEventListener('input', function(e){
  store.editingSong.ghostWord = e.target.value.toUpperCase();
  store.editingSong.ghostAuto = false;
  renderSongGhostControl();
});
document.getElementById('songGhostWord').addEventListener('blur', function(){ renderSongGhostControl(); });
document.getElementById('btnGhostAuto').addEventListener('click', function(){
  store.editingSong.title = document.getElementById('songTitleInput').value.trim();
  store.editingSong.ghostAuto = true; store.editingSong.ghostOn = true; refreshGhost(store.editingSong);
  if(!store.editingSong.ghostWord) toast('Não achei uma palavra boa no título — escreva a que quiser.');
  renderSongGhostControl();
});
document.getElementById('songTitleInput').addEventListener('input', function(e){
  if(store.editingSong && store.editingSong.ghostAuto !== false){
    store.editingSong.title = e.target.value.trim(); refreshGhost(store.editingSong); renderSongGhostControl();
  }
});
document.getElementById('songTitleInput').addEventListener('input', function(e){
  store.titleAutoFilled = false;
  e.target.classList.remove('needsTitle');
});
}
