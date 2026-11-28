/* export/jobs.js — Lista de vídeos a gerar, entrada das linhas e seleção.
   Código da v51 (index.html, commit ea122ef), separado em módulos na Etapa 1. */
import { store } from '../core/store.js';
import { SPEED_LEVELS } from '../core/scenes.js';
import { findSong, scheduleSave } from '../storage/library.js';
import { renderExportCueList } from '../ui/exportCues.js';
import { LAYOUT_STYLE, OV_DUR_MS, ovStepMs, overlayWords } from '../core/straightLayout.js';
import { STAGGER_MS, totalDurationMsV2 } from '../core/timing.js';

/* =========================================================================
   v45 — ENTRADA DAS LINHAS (junto / em seguida), GERAR SÓ OS SLIDES ESCOLHIDOS,
   MARCAS DE ALTERADO E ESTIMATIVA DE TEMPO
   ========================================================================= */
export var LINE_PAUSE_DEFAULT = 0.8;
store.exportSel = {};              /* slideId -> false quando desmarcado (ausente = marcado) */
store.exportSelBlank = true;       /* o slide "00 sem letra" do início */
store.exportSelSong = '';
export function songOfProgram(){ return store.program.length ? findSong(store.program[0].songId) : null; }
/* ---- entrada das linhas: da música (controles da aba) e, se tiver, a do slide (vale mais) ---- */
export function lineEntryFromControls(){
  var seq = document.getElementById('exportLineEntry').value === 'seq';
  var p = parseFloat(document.getElementById('exportLinePause').value);
  if(!(p >= 0)) p = LINE_PAUSE_DEFAULT;
  return { seq: seq, pauseSec: Math.min(10, p) };
}
export function lineEntryOfItem(item, base){
  var o = item && item.lineEntry;
  if(o && (o.mode === 'seq' || o.mode === 'junto')){
    var p = (typeof o.pauseSec === 'number' && o.pauseSec >= 0) ? o.pauseSec : base.pauseSec;
    return { seq: o.mode === 'seq', pauseSec: Math.min(10, p) };
  }
  return base;
}
export function applyLineEntryToControls(song){
  var le = song && song.lineEntry;
  document.getElementById('exportLineEntry').value = (le && le.mode === 'seq') ? 'seq' : 'junto';
  document.getElementById('exportLinePause').value = String((le && typeof le.pauseSec === 'number') ? le.pauseSec : LINE_PAUSE_DEFAULT);
}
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
export function exportRenderParams(){
  var res = document.getElementById('exportRes').value, rp = res.split('x');
  return { res: res, width: parseInt(rp[0], 10), height: parseInt(rp[1], 10),
    fps: parseInt(document.getElementById('exportFps').value, 10) || 24,
    durationSec: parseFloat(document.getElementById('exportHold').value) || 16,
    speed: parseFloat(document.getElementById('exportSpeed').value) || 1,
    scale: parseFloat(document.getElementById('exportSceneQuality').value) || 1 };
}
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
export function collectExportJobs(){
  var bgOnly = document.getElementById('exportBgOnly').checked;
  var loopOn = document.getElementById('exportLoop').checked;
  var loopMs = (parseFloat(document.getElementById('exportLoopSec').value) || 8) * 1000;
  var jobs = store.program.map(function(it){ return Object.assign({}, it, {cycleBg:true}); });
  var seenBg = {};
  if(bgOnly){
    jobs = [];
    store.program.forEach(function(it){
      var key = JSON.stringify([it.bg, it.colorFlowGroupIndex||0]);
      if(seenBg[key]) return;
      seenBg[key] = true;
      jobs.push(Object.assign({}, it, {noText:true, instrumental:false, cycleBg:true, ghostWord:'', loopMs: loopOn ? loopMs : 0}));
    });
  }
  if(loopOn && !bgOnly){ jobs = store.program.map(function(it){ return Object.assign({}, it, {loopMs: loopMs}); }); }
  var blankFirst = document.getElementById('exportBlankFirst').checked && !bgOnly;
  if(blankFirst){
    jobs.unshift(Object.assign({}, store.program[0], {noText:true, cycleBg:true, blankIntro:true, loopMs: loopOn ? loopMs : 0}));
  }
  var numOffset = blankFirst ? 1 : 0;
  var darkenOn = document.getElementById('exportDarken').checked;
  var speedSel = document.getElementById('exportSceneSpeed').value || 'auto';
  var sceneScale = parseFloat(document.getElementById('exportSceneQuality').value) || 1;
  jobs.forEach(function(j){
    j.darken = darkenOn; j.sceneScale = sceneScale;
    if(speedSel !== 'auto' && SPEED_LEVELS[speedSel]) j.sceneLoops = SPEED_LEVELS[speedSel].loops;
    else j.sceneLoops = j.sceneLoops || 1;
  });
  jobs.forEach(function(j, ix){ j.orderIdx = ix; });    /* posição na música inteira: a numeração dos arquivos não muda quando só alguns são gerados */
  return { jobs: jobs, bgOnly: bgOnly, numOffset: numOffset, sceneScale: sceneScale };
}
export function jobKey(j){ return j.blankIntro ? '__blank' : j.slideId; }
export function jobSelected(j){ return j.blankIntro ? store.exportSelBlank : store.exportSel[j.slideId] !== false; }
export function selBlankRowOn(){ return document.getElementById('exportBlankFirst').checked && !document.getElementById('exportBgOnly').checked; }
export function selCounts(){
  var on = 0, total = store.program.length;
  store.program.forEach(function(it){ if(store.exportSel[it.slideId] !== false) on++; });
  if(store.program.length && selBlankRowOn()){ total++; if(store.exportSelBlank) on++; }
  return { on: on, total: total };
}
export function exportSelActive(){
  if(!store.program.length || document.getElementById('exportBgOnly').checked) return false;
  var c = selCounts(); return c.on < c.total;
}
