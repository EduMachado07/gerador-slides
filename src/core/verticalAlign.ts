/* Etapa 5 (D-069): posição vertical do bloco de texto em cada slide — em cima, no centro ou embaixo.
   Sem escolha (ou com 'center'), o layout fica igual ao da v51. */
import type { ProgramItem, SlideLayout, VAlign } from './types.js';

/** Distância entre o bloco de texto e a borda (fração da altura) quando o texto fica em cima ou embaixo. */
export var VALIGN_MARGIN_FRAC = 0.08;

export function isVAlign(v: unknown): v is VAlign { return v === 'top' || v === 'center' || v === 'bottom'; }

/** Topo e base do bloco de texto, em coordenadas relativas ao centro da tela. */
export function blockExtent(layout: SlideLayout): { top: number; bottom: number } | null {
  if(!layout.lines.length) return null;
  var top = Infinity, bottom = -Infinity;
  layout.lines.forEach(function(l, i){
    var y = layout.yPositions[i], half = l.fontSize / 2;
    if(y - half < top) top = y - half;
    if(y + half > bottom) bottom = y + half;
  });
  return { top: top, bottom: bottom };
}

/** Move o bloco inteiro para cima ou para baixo. O espaço entre as linhas, a rotação e as animações não mudam.
    O ajuste fino do slide (`txtShift`) continua valendo depois do alinhamento. */
export function alignLayoutVertically(layout: SlideLayout, item: Pick<ProgramItem, 'vAlign' | 'txtShift'>, h: number): SlideLayout {
  var v = item.vAlign;
  if(v !== 'top' && v !== 'bottom') return layout;
  var ext = blockExtent(layout);
  if(!ext) return layout;
  var margin = h * VALIGN_MARGIN_FRAC;
  var delta = v === 'top' ? (-h / 2 + margin) - ext.top : (h / 2 - margin) - ext.bottom;
  var fine = (typeof item.txtShift === 'number') ? item.txtShift * h : 0;
  return Object.assign({}, layout, { yPositions: layout.yPositions.map(function(y){ return y + delta - fine; }) });
}
