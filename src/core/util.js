/* core/util.js — Utilidades puras: ids, escape de HTML, nomes de arquivo, acentos.
   Código da v51 (index.html, commit ea122ef), separado em módulos na Etapa 1. */

/* =========================================================================
   UTILITIES
   ========================================================================= */
export function uid(){ return 'id_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2,8); }
export function esc(s){ return String(s==null?'':s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;'); }
export function sanitizeFileName(s){
  var out = String(s||'slide').normalize('NFD').replace(/[\u0300-\u036f]/g,'')
    .replace(/[^a-zA-Z0-9_-]+/g,'_').replace(/_+/g,'_').replace(/^_|_$/g,'');
  return out || 'slide';
}
export function pickRandom(arr){ return arr[Math.floor(Math.random()*arr.length)]; }
/* =========================================================================
   IMAGE SEARCH (Openverse) — search once for a group of selected slides,
   apply the chosen image as background to all of them at once.
   ========================================================================= */
/* =========================================================================
   SEARCH QUERY BUILDING: extract keywords (not whole sentences), translate
   common worship/hymn vocabulary to English (Openverse's corpus is mostly
   English-tagged), and bias toward Christian, background-style imagery.
   ========================================================================= */
export function stripAccents(w){ return String(w||'').normalize('NFD').replace(/[\u0300-\u036f]/g,''); }
