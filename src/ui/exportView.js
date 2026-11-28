/* ui/exportView.js — Aba Exportar: escolha da música e parâmetros ditados pelo Claude.
   Código da v51 (index.html, commit ea122ef), separado em módulos na Etapa 1. */
import { store } from '../core/store.js';
import { esc } from '../core/util.js';
import { toast } from './dom.js';
import { applyThemeToSong, bgLabelText, songLyricsText } from './theme.js';
import { findSong, scheduleSave } from '../storage/library.js';
import { renderSongsList } from './songsList.js';
import { buildProgramFromSong } from '../core/program.js';
import { applyLineEntryToControls } from '../export/jobs.js';
import { renderExportCueList } from './exportCues.js';
import { clearExportResults } from '../export/results.js';
import { EXPORT_DEFAULTS, applySongExportCfg, onExportCfg, resetSongExportCfg, setExportCfg } from '../export/exportCfg.js';

/* =========================================================================
   EXPORT VIEW: program building (which slides to render)
   ========================================================================= */
store.program = [];
export function refreshExportPickers(){
  var pick = document.getElementById('exportSourcePick');
  var prevPick = pick.value;
  pick.innerHTML = store.state.songs.map(function(s){ return '<option value="'+s.id+'">'+esc(s.title)+'</option>'; }).join('') ||
    '<option value="">(nenhuma música criada)</option>';
  if(prevPick && findSong(prevPick)) pick.value = prevPick;
}
/* v42 — parâmetros de exportação ditados pelo Claude (song.exportCfg), aplicados nos controles da aba Exportar.
   Etapa 4 (D-054): a configuração fica em export/exportCfg.js; os campos da aba mostram e alteram esse objeto. */
var EXPORT_CTRL = {res:'exportRes', fps:'exportFps', hold:'exportHold', speed:'exportSpeed', loop:'exportLoop', loopSec:'exportLoopSec',
                   bgOnly:'exportBgOnly', blankFirst:'exportBlankFirst', darken:'exportDarken', sceneSpeed:'exportSceneSpeed', sceneQuality:'exportSceneQuality',
                   lineEntry:'exportLineEntry', linePause:'exportLinePause'};
function setExportControls(cfg){
  Object.keys(EXPORT_CTRL).forEach(function(k){
    if(cfg[k] === undefined) return;
    var el = document.getElementById(EXPORT_CTRL[k]); if(!el) return;
    if(el.type === 'checkbox') el.checked = !!cfg[k]; else el.value = String(cfg[k]);
  });
}
/* Campo da aba → configuração (antes de qualquer outro aviso de "change" do campo). */
function readExportControl(k){
  var el = document.getElementById(EXPORT_CTRL[k]); if(!el) return;
  var o = {}; o[k] = el.type === 'checkbox' ? el.checked : el.value;
  setExportCfg(o, 'dom');
}
export function exportCfgText(cfg){
  var c = Object.assign({}, EXPORT_DEFAULTS, cfg || {});
  var speedName = {'1.5':'lenta', '1.3':'suave', '1':'normal', '0.65':'rápida'}[String(c.speed)] || String(c.speed);
  var qName = {'1':'total', '0.75':'média', '0.5':'econômica'}[String(c.sceneQuality)] || String(c.sceneQuality);
  var sName = {auto:'a de cada música/slide', slow:'devagar', mid:'médio', fast:'rápido'}[c.sceneSpeed] || c.sceneSpeed;
  var parts = [String(c.res).replace('x', '×'), c.fps + ' quadros/s', c.hold + ' s por vídeo', 'animação ' + speedName,
    'fundo: qualidade ' + qName + ', velocidade ' + sName, c.blankFirst ? 'com slide sem letra no início' : 'sem slide sem letra no início'];
  if(c.loop) parts.push('loop contínuo de ' + c.loopSec + ' s');
  if(c.bgOnly) parts.push('só fundo');
  if(c.darken) parts.push('fundo escurecido');
  return parts.join(' · ');
}
function applyExportCfgFromSong(song){
  var card = document.getElementById('exportCfgCard'), note = document.getElementById('exportCfgNote');
  var has = applySongExportCfg(song);              // só reaplica se mudou a música ou o que o Claude ditou (ajustes manuais depois ficam)
  if(card){
    card.style.display = has ? '' : 'none';
    if(has && note) note.innerHTML = '⚙ <b>Parâmetros ditados pelo Claude já aplicados:</b> ' + esc(exportCfgText(song.exportCfg)) + '<br><span style="font-size:.74rem;">É só tocar em ▶ Gerar vídeos. Pode ajustar qualquer campo abaixo à mão.</span>';
  }
}
export function renderExportBgNote(){
  var el = document.getElementById('exportBgNote'); if(!el) return;
  var id = document.getElementById('exportSourcePick').value;
  var song = id ? findSong(id) : null;
  applyExportCfgFromSong(song);
  applyLineEntryToControls(song);
  renderExportCueList();
  if(!song){ el.textContent = ''; return; }
  el.innerHTML = '<b>Fundo desta música:</b> ' + esc(bgLabelText(song.defaultBg)) + (song.bgNote ? '<br>🎨 ' + esc(song.bgNote) : '') +
    '<br><span style="font-size:.74rem;">Para trocar à mão: aba Músicas → Editar → Fundo.</span>';
}

/* Instruções de topo da v51 (eventos e início), na ordem original. */
export function setupExportView(){
/* Etapa 4 (D-054): a configuração mostra-se nos campos; cada campo alterado grava na configuração primeiro. */
onExportCfg(function(cfg, origin){ if(origin !== 'dom') setExportControls(cfg); });
Object.keys(EXPORT_CTRL).forEach(function(k){
  var el = document.getElementById(EXPORT_CTRL[k]); if(!el) return;
  readExportControl(k);                         /* valores iniciais da aba (os mesmos da v51) */
  el.addEventListener('input', function(){ readExportControl(k); });
  el.addEventListener('change', function(){ readExportControl(k); });
});
document.getElementById('btnLoadProgram').addEventListener('click', function(){
  var id = document.getElementById('exportSourcePick').value;
  if(!id) { toast('Nada para carregar.'); return; }
  var song = findSong(id);
  if(!song) return;
  var flat = buildProgramFromSong(song);
  store.program = flat;
  store.exportSel = {}; store.exportSelBlank = true;     /* v45: carregar de novo = todos os slides marcados */
  renderExportCueList();
  clearExportResults();
  toast('Programa carregado (' + store.program.length + ' slide(s)).');
  renderExportBgNote();
});
document.getElementById('btnExportCfgReset').addEventListener('click', function(){
  var id = document.getElementById('exportSourcePick').value;
  var song = id ? findSong(id) : null;
  if(song){ delete song.exportCfg; scheduleSave(); }
  resetSongExportCfg();
  applyExportCfgFromSong(song);
  toast('Voltei aos padrões do app.');
});
document.getElementById('exportSourcePick').addEventListener('change', renderExportBgNote);
document.getElementById('btnExportSuggestBg').addEventListener('click', function(){
  var id = document.getElementById('exportSourcePick').value;
  var song = id ? findSong(id) : null;
  if(!song){ toast('Escolha uma música.'); return; }
  var sug = applyThemeToSong(song, song.title, songLyricsText(song), true);
  if(!sug){ toast('Nenhum tema reconhecido no título nem na letra — mantive o fundo atual.'); renderExportBgNote(); return; }
  scheduleSave(); renderSongsList();
  store.program = buildProgramFromSong(song);
  renderExportCueList(); clearExportResults(); renderExportBgNote();
  toast('Fundo trocado: ' + sug.label + '.');
});
}
