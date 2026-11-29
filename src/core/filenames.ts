/* core/filenames.ts — Nomes de pasta e de arquivo válidos no Windows.
   Código da v51 (index.html, commit ea122ef), separado em módulos e convertido para TypeScript na Etapa 1. */
import { sanitizeFileName } from './util.js';
import { SCENES_BY_KEY } from './scenes.js';
import type { ProgramItem } from './types.js';

export function exportFileName(item: ProgramItem, ext: string, numOffset: number): string {
  var i = item.orderIdx as number;
    var phrase = item.lines.map(function(l){ return l.text; }).filter(Boolean).join(' ').replace(/\*/g, '').replace(/\s+/g, ' ').trim();   /* v43: a frase inteira do slide (era: título + 6 palavras) */
    var numTxt = String(i+1-numOffset).padStart(2,'0');
    var name = item.blankIntro
      ? sanitizeFileName('00 SEM LETRA') + '.' + ext
      : item.instrumental
      ? sanitizeFileName(numTxt + ' INSTRUMENTAL SEM LETRA') + '.' + ext   /* v44: instrumental no meio = NN_INSTRUMENTAL_SEM_LETRA */
      : item.noText
      ? sanitizeFileName('FUNDO ' + String(i+1).padStart(2,'0') + ' ' + (item.bg && item.bg.type === 'scene' ? ((SCENES_BY_KEY[item.bg.value] || {}).label || item.bg.value) : (item.bg && item.bg.value ? String(item.bg.value).split(/[\\/]/).pop()!.replace(/\.[a-z0-9]+$/i,'') : (item.bg ? item.bg.type : 'fundo')))) + '.' + ext
      : slideFileBase(numTxt, phrase || 'slide') + '.' + ext;
  return name;
}
export function fmtMB(n: number | string | null | undefined): string { n = Number(n)||0; return n >= 1048576 ? (n/1048576).toFixed(1).replace('.',',') + ' MB' : Math.max(1, Math.round(n/1024)) + ' KB'; }
export function folderNameFromTitle(t: unknown): string {
  var s2 = String(t||'').replace(/[\u0000-\u001f]+/g,' ').replace(/\s*[:\/\\|]\s*/g,' - ').replace(/[*?"<>]+/g,'-')
    .replace(/\s+/g,' ').replace(/-{2,}/g,'-').replace(/^[\s.-]+|[\s.-]+$/g,'');
  if(s2.length > 80) s2 = s2.slice(0,80).replace(/[\s.-]+$/,'');
  if(/^(con|prn|aux|nul|com[1-9]|lpt[1-9])$/i.test(s2)) s2 += '-';
  return s2 || 'Sem título';
}
/* nome do arquivo de um slide com letra: número + a frase inteira do slide (sem o título da música) */
export function slideFileBase(numTxt: string, phrase: string): string {
  var base = sanitizeFileName(numTxt + ' ' + phrase);
  var MAX = 100;                                  /* Windows: caminho inteiro limitado a ~260 caracteres */
  if(base.length > MAX){
    base = base.slice(0, MAX);
    var cut = base.lastIndexOf('_');
    if(cut > numTxt.length + 10) base = base.slice(0, cut);
    base = base.replace(/_+$/,'');
  }
  return base;
}
