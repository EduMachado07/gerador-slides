/* export/jobs.js — Lista de vídeos a gerar, entrada das linhas e seleção.
   Código da v51 (index.html, commit ea122ef), separado em módulos na Etapa 1. */
import { store } from '../core/store.js';
import { findSong, scheduleSave } from '../storage/library.js';
import { renderExportCueList } from '../ui/exportCues.js';
import { LAYOUT_STYLE, OV_DUR_MS, ovStepMs, overlayWords } from '../core/straightLayout.js';
import { STAGGER_MS, totalDurationMsV2 } from '../core/timing.js';
import { LINE_PAUSE_DEFAULT as LPD, applySongLineEntry, collectJobs, exportCfg, lineEntryBase, lineEntryOfItem as leOfItem, renderParams } from './exportCfg.js';

/* =========================================================================
   v45 — ENTRADA DAS LINHAS (junto / em seguida), GERAR SÓ OS SLIDES ESCOLHIDOS,
   MARCAS DE ALTERADO E ESTIMATIVA DE TEMPO
   ========================================================================= */
export var LINE_PAUSE_DEFAULT = LPD;
store.exportSel = {};              /* slideId -> false quando desmarcado (ausente = marcado) */
store.exportSelBlank = true;       /* o slide "00 sem letra" do início */
store.exportSelSong = '';
export function songOfProgram(){ return store.program.length ? findSong(store.program[0].songId) : null; }
/* ---- entrada das linhas: da música (controles da aba) e, se tiver, a do slide (vale mais) ---- */
/* Etapa 4 (D-054): os valores vêm da configuração da geração (export/exportCfg.js), não da tela. */
export function lineEntryFromControls(){ return lineEntryBase(exportCfg); }
export function lineEntryOfItem(item, base){ return leOfItem(item, base); }
export function applyLineEntryToControls(song){ applySongLineEntry(song); }
export function saveLineEntryToSong(){
  var id = document.getElementById('exportSourcePick').value;
  var song = id ? findSong(id) : null;
  if(song){
    var le = lineEntryFromControls();
    song.lineEntry = { mode: le.seq ? 'seq' : 'junto', pauseSec: le.pauseSec };
    scheduleSave();
  }
  renderExportCueList();
}
export function itemAnimEndMs(item, le, speed){
  var lines = (item.lines || []).filter(function(l){ return l && l.text; });
  if(item.noText || !lines.length) return 0;
  var spm = (item.energy && item.layoutMode !== 'solto') ? speed * LAYOUT_STYLE.energySpeedFactor : speed;
  var owd = overlayWords(item);
  if(owd) return (((owd.length - 1) * ovStepMs(item.overlay)) + OV_DUR_MS) * spm;       /* v48: palavra gigante */
  return totalDurationMsV2(item.anim, lines, {holdSec: 0, staggerMs: STAGGER_MS * speed, speedMult: spm, seq: le.seq, pauseMs: Math.round(le.pauseSec * 1000), reveal: item.reveal || null});
}
export function exportRenderParams(){ return renderParams(exportCfg); }
export function renderLineEntryUi(){
  var le = lineEntryFromControls();
  document.getElementById('exportLinePauseField').style.display = le.seq ? '' : 'none';
  var note = document.getElementById('exportLineEntryNote');
  if(!note) return;
  var anySeq = le.seq || store.program.some(function(it){ return it.lineEntry && it.lineEntry.mode === 'seq'; });
  if(!anySeq || !store.program.length){ note.style.display = 'none'; note.textContent = ''; return; }
  var rp = exportRenderParams(), worst = 0, wi = -1;
  store.program.forEach(function(it, i){ var e = itemAnimEndMs(it, lineEntryOfItem(it, le), rp.speed); if(e > worst){ worst = e; wi = i; } });
  var secs = (Math.round(worst / 100) / 10).toString().replace('.', ',');
  note.style.display = '';
  note.textContent = '↳ Entrada em seguida: o slide mais comprido (Q' + (wi + 1) + ') leva ~' + secs + ' s para entrar inteiro' +
    (worst / 1000 + 1.5 > rp.durationSec ? ' — passa do tempo do vídeo (' + rp.durationSec + ' s), então esse vídeo se estica sozinho.' : '. Cabe no tempo do vídeo (' + rp.durationSec + ' s).');
}
/* ---- lista de vídeos a gerar (a mesma pra gerar, marcar alterados e estimar) ---- */
export function collectExportJobs(){ return collectJobs(store.program, exportCfg); }
export function jobKey(j){ return j.blankIntro ? '__blank' : j.slideId; }
export function jobSelected(j){ return j.blankIntro ? store.exportSelBlank : store.exportSel[j.slideId] !== false; }
export function selBlankRowOn(){ return !!exportCfg.blankFirst && !exportCfg.bgOnly; }
export function selCounts(){
  var on = 0, total = store.program.length;
  store.program.forEach(function(it){ if(store.exportSel[it.slideId] !== false) on++; });
  if(store.program.length && selBlankRowOn()){ total++; if(store.exportSelBlank) on++; }
  return { on: on, total: total };
}
export function exportSelActive(){
  if(!store.program.length || exportCfg.bgOnly) return false;
  var c = selCounts(); return c.on < c.total;
}
