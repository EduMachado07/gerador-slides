/* export/estimate.js — Estimativa de tempo da geração.
   Código da v51 (index.html, commit ea122ef), separado em módulos na Etapa 1. */
import { store } from '../core/store.js';
import { collectExportJobs, exportRenderParams, exportSelActive, itemAnimEndMs, jobSelected, lineEntryFromControls, lineEntryOfItem } from './jobs.js';

/* ---- estimativa de tempo: aprende com o tempo real das últimas gerações neste PC ---- */
var TIMING_KEY = 'gsa_timing_v1';
function timingLoad(){ try{ return JSON.parse(localStorage.getItem(TIMING_KEY) || '{}') || {}; }catch(e){ return {}; } }
function timingKey(res, fps, scale, scene){ return res + '|' + fps + '|' + scale + '|' + (scene ? 'cena' : 'liso'); }
function timingMsPerFrame(res, fps, scale, scene){
  var t = timingLoad(), k = timingKey(res, fps, scale, scene);
  if(t[k] > 0) return { ms: t[k], learned: true };
  var parts = res.split('x'), px = (parseInt(parts[0], 10) * parseInt(parts[1], 10)) / (1920 * 1200);
  return { ms: (scene ? 52 * (0.35 + 0.65 * scale) : 14) * px, learned: false };    /* chute inicial: o PC de casa gastou ~52 ms por quadro com fundo animado em 1920×1200 */
}
export function timingRecord(res, fps, scale, scene, msPerFrame){
  if(!(msPerFrame > 0)) return;
  try{
    var t = timingLoad(), k = timingKey(res, fps, scale, scene);
    t[k] = t[k] > 0 ? Math.round((t[k] * 0.5 + msPerFrame * 0.5) * 10) / 10 : Math.round(msPerFrame * 10) / 10;
    localStorage.setItem(TIMING_KEY, JSON.stringify(t));
  }catch(e){}
}
function fmtDur(sec){
  sec = Math.max(1, Math.round(sec));
  if(sec < 90) return sec + ' s';
  var m = Math.round(sec / 60);
  if(m < 90) return m + ' min';
  return Math.floor(m / 60) + ' h' + (m % 60 ? ' ' + (m % 60) + ' min' : '');
}
export function jobVideoSeconds(job, rp, le){
  if(job.loopMs) return job.loopMs / 1000;
  return Math.max(rp.durationSec, itemAnimEndMs(job, lineEntryOfItem(job, le), rp.speed) / 1000 + 1.5);
}
export function exportEstimateText(){
  if(!store.program.length) return '';
  var rp = exportRenderParams(), le = lineEntryFromControls(), cj = collectExportJobs();
  var sel = (!cj.bgOnly && exportSelActive()) ? cj.jobs.filter(jobSelected) : cj.jobs;
  if(!sel.length) return 'Nenhum slide marcado.';
  var total = 0, learnedAll = true;
  sel.forEach(function(j){
    var scene = !!(j.bg && j.bg.type === 'scene');
    var tm = timingMsPerFrame(rp.res, rp.fps, j.sceneScale || rp.scale, scene);
    if(!tm.learned) learnedAll = false;
    total += jobVideoSeconds(j, rp, le) * rp.fps * tm.ms / 1000;
  });
  return '⏱ ' + sel.length + ' vídeo' + (sel.length === 1 ? '' : 's') + ' ≈ ' + fmtDur(total) +
    (learnedAll ? ' (pelo tempo real das suas últimas gerações neste PC)' : ' (chute inicial — fica mais certo depois da primeira geração)');
}
