/* export/results.js — Resultados e progresso da geração.
   Código da v51 (index.html, commit ea122ef), separado em módulos na Etapa 1. */
import { store } from '../core/store.js';
import { fundosInit } from '../storage/fundos.js';
import { fsInit } from './folder.js';
import { queueRun } from './queue.js';
import { emitGen } from './genEvents.js';

export var exportResults = [];
export function clearExportResults(){
  exportResults.forEach(function(r){ try{ if(r.url) URL.revokeObjectURL(r.url); }catch(e){} });
  exportResults = [];
  renderExportResults();
}
/* Etapa 4 (D-054): a lista na tela é desenhada por quem escuta o aviso 'results' (ui/genView.js na interface da v51). */
export function renderExportResults(){ emitGen('results'); }
store.exportBeat = Date.now();       /* v51: a cada progresso (ou início de slide) — o vigia da fila usa isso pra saber se travou */
export function setExportProgress(current, total, label){
  store.exportBeat = Date.now();
  emitGen('progress', { current: current, total: total, label: label, queue: !!(queueRun && queueRun.active) });
}

/* Instruções de topo da v51 (eventos e início), na ordem original. */
export function setupResults(){
fsInit();
fundosInit();
}
