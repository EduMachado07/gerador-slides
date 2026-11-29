/* core/util.ts — Utilidades puras: ids, escape de HTML, nomes de arquivo, acentos.
   Código da v51 (index.html, commit ea122ef), separado em módulos e convertido para TypeScript na Etapa 1. */

export function uid(): string { return 'id_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2,8); }
export function esc(s: unknown): string { return String(s==null?'':s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;'); }
export function sanitizeFileName(s: unknown): string {
  var out = String(s||'slide').normalize('NFD').replace(/[\u0300-\u036f]/g,'')
    .replace(/[^a-zA-Z0-9_-]+/g,'_').replace(/_+/g,'_').replace(/^_|_$/g,'');
  return out || 'slide';
}
export function pickRandom<T>(arr: T[]): T { return arr[Math.floor(Math.random()*arr.length)]; }
export function stripAccents(w: unknown): string { return String(w||'').normalize('NFD').replace(/[\u0300-\u036f]/g,''); }
