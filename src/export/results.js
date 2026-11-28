/* export/results.js — Resultados e progresso da geração.
   Código da v51 (index.html, commit ea122ef), separado em módulos na Etapa 1. */
import { store } from '../core/store.js';
import { esc } from '../core/util.js';
import { fundosInit } from '../storage/fundos.js';
import { fmtMB } from '../core/filenames.js';
import { fsInit } from './folder.js';
import { queueRun } from './queue.js';

export var exportResults = [];
export function clearExportResults(){
  exportResults.forEach(function(r){ try{ if(r.url) URL.revokeObjectURL(r.url); }catch(e){} });
  exportResults = [];
  renderExportResults();
}
export function renderExportResults(){
  var wrap = document.getElementById('exportResults');
  if(exportResults.length === 0){
    wrap.innerHTML = '<div class="emptyState">Nenhum vídeo gerado ainda.</div>';
    document.getElementById('btnDownloadZip').disabled = true;
    return;
  }
  wrap.innerHTML = exportResults.map(function(r){
    if(r.saved){
      return '<div class="resultItem">' +
        '<div class="meta grow"><b>✓ '+esc(r.name)+'</b><span>📁 '+esc(r.folder)+' · '+fmtMB(r.size)+'</span></div>' +
      '</div>';
    }
    return '<div class="resultItem">' +
      '<video src="'+r.url+'" muted loop autoplay playsinline></video>' +
      '<div class="meta grow"><b>'+esc(r.name)+'</b><span>'+esc(r.songTitle||'')+'</span></div>' +
      '<a class="btn btn-primary" href="'+r.url+'" download="'+esc(r.name)+'">Baixar</a>' +
    '</div>';
  }).join('');
  document.getElementById('btnDownloadZip').disabled = !exportResults.some(function(r){ return r.blob; });
}
store.exportBeat = Date.now();       /* v51: a cada progresso (ou início de slide) — o vigia da fila usa isso pra saber se travou */
export function setExportProgress(current, total, label){
  store.exportBeat = Date.now();
  try{ if(queueRun && queueRun.active && label) document.getElementById('queueNow').textContent = label; }catch(e){}
  var bar = document.getElementById('exportProgressBar');
  var txt = document.getElementById('exportProgressText');
  if(total <= 0){ bar.style.width = '0%'; txt.textContent = 'Nenhuma exportação em andamento.'; return; }
  bar.style.width = Math.round((current/total)*100) + '%';
  txt.textContent = label;
}

/* Instruções de topo da v51 (eventos e início), na ordem original. */
export function setupResults(){
fsInit();
fundosInit();
}
