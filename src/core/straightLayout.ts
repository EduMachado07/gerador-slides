/* core/straightLayout.ts — Layout "reto" e palavra gigante.
   Código da v51 (index.html, commit ea122ef), separado em módulos e convertido para TypeScript na Etapa 1. */
import { stripAccents } from './util.js';
import { computeLineLayout } from './layout.js';
import type { Bg, Line, MeasureAt, Overlay, PlanLine, ProgramItem, Slide, SlideLayout } from './types.js';
import { alignLayoutVertically } from './verticalAlign.js';

export interface LayoutStyle {
  boldByLines: Record<number, number>; boldFrac?: number; scriptFrac: number; safeFrac: number; gapFrac: number; spacingFrac: number;
  shiftUpFrac: number; fireShiftFrac: number; defMult: number; smallMult: number; midMult: number; bigMult: number; hugeMult: number;
  maxBlockFrac: number; energyTiltDeg: number; energySpeedFactor: number; vlMult: number[];
}
export interface StraightOpts { scale?: number; shift?: number | null; energy?: boolean; safeFrac?: number }

/* =========================================================================
   v39 — DESENHO "RETO" (estilo Meia Noite, aprovado pelo usuário em 21/11/2026)
   Linhas retas e centralizadas, uma embaixo da outra, sem giro nem sobreposição.
   Todas as palavras saem do mesmo tamanho (0,95×); quem escolhe as grandes/médias/
   pequenas é o pedido ao Claude (line.sz = { palavra: multiplicador }).
   Mesma matemática dos scripts que geraram os vídeos da Meia Noite.
   ========================================================================= */
export var MN_STYLE = { bold:'bebas', script:'greatvibes', color:'#f6e6c4', anim:'word', layout:'reto' };
/* Valores medidos nos 10 slides aprovados da Meia Noite: base do negrito por nº de linhas (1 linha 0,15 · 2 linhas 0,125 · 3 linhas 0,115 · 4+ 0,10 × altura),
   script ≈ 0,18 × altura, palavra normal 0,95×, pequena 0,7×, média 1,45×, grande 1,9×, enorme 2,6×, largura segura 0,86×. */
export var LAYOUT_STYLE: LayoutStyle = { boldByLines:{1:0.15, 2:0.125, 3:0.115, 4:0.10}, scriptFrac:0.18, safeFrac:0.86, gapFrac:0.28, spacingFrac:0.03, shiftUpFrac:0, fireShiftFrac:0.06,
                     defMult:0.95, smallMult:0.7, midMult:1.45, bigMult:1.9, hugeMult:2.6, maxBlockFrac:0.78,
                     energyTiltDeg:2.2, energySpeedFactor:0.85/1.3, vlMult:[1, 1.25, 1.55, 1.9] };
export var OV_DUR_MS = 650, OV_PAUSE_DEFAULT = 0.35;      /* v48: palavra gigante — duração da entrada de cada palavra e pausa padrão entre elas (s) */
/* Estilo "Energia" (refrão da Meia Noite, slides 5 e 6): bloco inclinado -2,2° e cada palavra alterna ±2,2° em zigue-zague;
   as palavras entram mais rápido (0,85 contra 1,30 dos versos). Automático em slide de estrofe repetida (refrão), com escolha manual. */
export function slideIsEnergy(sl: Partial<Slide> | null | undefined): boolean { return sl && sl.mood === 'energia' ? true : (sl && sl.mood === 'calmo' ? false : !!(sl && sl.refrao)); }
export function boldFracFor(nLines: number): number { var B = LAYOUT_STYLE.boldByLines; return B[Math.min(4, Math.max(1, nLines))] || 0.115; }
export function wordKey(w: unknown): string { return stripAccents(String(w||'')).toLowerCase().replace(/[^a-z0-9\-]+/g,''); }
export function computeStraightLayout(slideId: string, lines: Line[], w: number, h: number, measureAt: MeasureAt, opts?: StraightOpts): SlideLayout {
  opts = opts || {};
  var C = LAYOUT_STYLE;
  var scale = (opts.scale! > 0.3 && opts.scale! < 3) ? opts.scale! : 1;
  var shiftUp = (typeof opts.shift === 'number' && opts.shift > -0.3 && opts.shift < 0.4) ? opts.shift : C.shiftUpFrac;
  var boldFrac = C.boldFrac != null ? C.boldFrac : boldFracFor(lines.length);
  var hasBold = lines.some(function(l){ return l.style !== 'script'; });
  var scriptScale = hasBold ? 1 : scale;
  var safe = w * (opts.safeFrac != null ? opts.safeFrac : C.safeFrac);      /* Etapa 4: área segura do Perfil do telão (D-057) */
  var spacing = h * C.spacingFrac;
  function plan(blockK: number, extraK?: number): PlanLine[] {
    var out: PlanLine[] = [];
    lines.forEach(function(line){
      var isScript = line.style === 'script';
      var style = isScript ? 'script' : 'bold';
      var text = isScript ? String(line.text || '') : String(line.text || '').toUpperCase();
      var bs = h * (isScript ? C.scriptFrac * scriptScale : boldFrac * scale) * blockK * (C.vlMult[(line.vl as number) | 0] || 1) * (extraK || 1);   /* v48: line.vl = verso inteiro maior (níveis 1 a 3) */
      var sz = line.sz || {};
      var raw = text.split(' ').filter(function(x){ return x.length > 0; });
      if(!raw.length) raw = [''];
      var sizes = raw.map(function(wd){
        if(isScript) return Math.max(4, Math.round(bs));
        var m = sz[wordKey(wd)];
        return Math.max(4, Math.round(bs * (m > 0 ? m : C.defMult)));
      });
      var intended = Math.max.apply(null, sizes), gap = bs * C.gapFrac, widths: number[] = [], tot = 0;
      function measureAll(){
        widths = raw.map(function(wd, i){ return measureAt(wd, style, sizes[i]); });
        tot = widths.reduce(function(a, b){ return a + b; }, 0) + gap * (raw.length - 1);
      }
      measureAll();
      if(tot > safe){
        var k = safe / tot;
        sizes = sizes.map(function(z){ return Math.max(4, Math.round(z * k)); });
        gap *= k; measureAll();
      }
      var guard = 0;
      while(tot > safe * 1.03 && guard < 8){
        sizes = sizes.map(function(z){ return Math.max(4, Math.round(z * 0.96)); });
        gap *= 0.96; measureAll(); guard++;
      }
      var words: PlanLine['words'] = [], x = -tot / 2;
      raw.forEach(function(wd, i){
        words.push({ text: wd, fontSize: sizes[i], textWidth: widths[i], xStart: x + tot / 2, yJitter: 0, rotation: opts!.energy ? (i % 2 ? 1 : -1) * C.energyTiltDeg : 0, xOffset: x + widths[i] / 2 });
        x += widths[i] + gap;
      });
      var fs = Math.max.apply(null, sizes);
      out.push({ text: text, style: style, fontSize: fs, lineHeight: fs * (isScript ? 1.05 : 1.0), xOffsetFrac: 0, words: words, _k: fs / intended });
    });
    return out;
  }
  var planLines = plan(1), kEq = 1;
  /* v48: se algum verso é "maior", a proporção entre os versos vale mesmo quando o maior estoura a largura: todos encolhem juntos */
  if(lines.some(function(l){ return (l.vl as number) > 0; })){
    kEq = Math.min.apply(null, planLines.map(function(l){ return l._k || 1; }));
    if(kEq < 0.999) planLines = plan(1, kEq); else kEq = 1;
  }
  var totalH = planLines.reduce(function(a, l){ return a + l.fontSize; }, 0) + spacing * Math.max(0, planLines.length - 1);
  if(planLines.length && totalH > h * C.maxBlockFrac){            // bloco alto demais: diminui tudo junto
    planLines = plan(h * C.maxBlockFrac / totalH, kEq);
    totalH = planLines.reduce(function(a, l){ return a + l.fontSize; }, 0) + spacing * Math.max(0, planLines.length - 1);
  }
  var y = -totalH / 2;
  var yPositions = planLines.map(function(l){ var yy = y + l.fontSize / 2; y += l.fontSize + spacing; return yy - h * shiftUp; });
  return { rotationDeg: opts.energy ? -C.energyTiltDeg : 0, lines: planLines, yPositions: yPositions };
}
export function isFireBg(bg: Bg | null | undefined): boolean { return !!(bg && bg.type === 'scene' && /^fogo/.test(String(bg.value || ''))); }
/* v48 — PALAVRA GIGANTE com o resto por cima. Um verso só, 2+ palavras: uma palavra (a última, por padrão) ocupa a tela inteira,
   translúcida, e as outras entram por cima, menores, brancas com contorno escuro (legíveis). Cada palavra entra sozinha, na ordem escolhida. */
export function overlayWordsFromLines(lines: Line[] | undefined): string[] | null {
  var ls = (lines || []).filter(function(l){ return l && String(l.text || '').trim(); });
  if(ls.length !== 1 || String(ls[0].text).indexOf('*') >= 0) return null;
  var ws = String(ls[0].text).split(' ').filter(function(x){ return x.length > 0; });
  return ws.length >= 2 ? ws : null;
}
export function overlayWords(item: ProgramItem | null | undefined): string[] | null {
  if(!item || !item.overlay || item.layoutMode === 'solto' || item.noText) return null;
  return overlayWordsFromLines(item.lines);
}
export function ovGiantIndex(ws: string[], o: Overlay | null | undefined): number {
  var p = o && o.palavra, n = ws.length;
  if(typeof p === 'number' && p >= 1 && p <= n) return p - 1;
  if(p === 'primeira') return 0;
  if(p === 'longa'){ var bi = 0; ws.forEach(function(x, i){ if(wordKey(x).length > wordKey(ws[bi]).length) bi = i; }); return bi; }
  return n - 1;
}
export function ovStepMs(o: Overlay | null | undefined): number { var p = (o && typeof o.pausa === 'number') ? Math.max(0, Math.min(3, o.pausa)) : OV_PAUSE_DEFAULT; return OV_DUR_MS + Math.round(p * 1000); }
export function computeOverlayLayout(item: ProgramItem, w: number, h: number, measureAt: MeasureAt): SlideLayout {
  var C = LAYOUT_STYLE, o: Overlay = item.overlay || {};
  var ws = overlayWords(item)!.map(function(x){ return x.toUpperCase(); }), n = ws.length;
  var gi = ovGiantIndex(ws, o), gStr = ws[gi];
  var scale = (item.txtScale > 0.3 && item.txtScale < 3) ? Math.min(item.txtScale, 1.3) : 1;
  var gSize = Math.max(8, Math.round(h * 0.62 * scale));
  var gW = measureAt(gStr, 'bold', gSize);
  if(gW > w * 0.92){ gSize = Math.max(8, Math.round(gSize * w * 0.92 / gW)); gW = measureAt(gStr, 'bold', gSize); }
  var rest = ws.filter(function(x, i){ return i !== gi; });
  var sSize = Math.max(Math.round(h * 0.07), Math.round(gSize * 0.36)), widths: number[] = [], gap = 0, tot = 0;
  function measureRest(){ gap = sSize * C.gapFrac; widths = rest.map(function(x){ return measureAt(x, 'bold', sSize); }); tot = widths.reduce(function(a, b){ return a + b; }, 0) + gap * (rest.length - 1); }
  measureRest();
  if(tot > w * 0.84){ sSize = Math.max(8, Math.round(sSize * w * 0.84 / tot)); measureRest(); }
  var shift = (typeof item.txtShift === 'number') ? item.txtShift : 0;
  var yG = -shift * h;
  var posMap = { acima: -0.30, meio: 0, abaixo: 0.30 };
  var yR = yG + gSize * (o.posicao && posMap[o.posicao] != null ? posMap[o.posicao] : 0);
  var giantFirst = o.ordem !== 'gigante-por-ultimo', stepMs = ovStepMs(o);
  var base = (typeof o.base === 'number' && o.base >= 0.15 && o.base <= 1) ? o.base : 0.35;
  function mk(str: string, size: number, wd: number, cx: number, kind: string, rank: number): PlanLine {
    return { text: str, style: 'bold', fontSize: size, lineHeight: size, xOffsetFrac: cx / w,
             words: [{ text: str, fontSize: size, textWidth: wd, xStart: 0, xOffset: 0, yJitter: 0, rotation: 0 }],
             ov: { kind: kind, rank: rank, stepMs: stepMs, alpha: base } };
  }
  var out = [mk(gStr, gSize, gW, 0, 'gigante', giantFirst ? 0 : n - 1)], ys = [yG], x = -tot / 2;
  rest.forEach(function(wd, i){
    out.push(mk(wd, sSize, widths[i], x + widths[i] / 2, 'frente', giantFirst ? i + 1 : i)); ys.push(yR);
    x += widths[i] + gap;
  });
  return { rotationDeg: 0, lines: out, yPositions: ys, overlay: true };
}
export function computeSlideLayout(item: ProgramItem, w: number, h: number, measureAt: MeasureAt): SlideLayout {
  return alignLayoutVertically(computeBaseLayout(item, w, h, measureAt), item, h);       /* Etapa 5 (D-069): em cima, centro ou embaixo */
}
function computeBaseLayout(item: ProgramItem, w: number, h: number, measureAt: MeasureAt): SlideLayout {
  if(overlayWords(item)) return computeOverlayLayout(item, w, h, measureAt);
  var safeFrac = (typeof item.safeFrac === 'number') ? item.safeFrac : null;      /* Etapa 4: área segura (só quando o perfil escolhe) */
  if(item.layoutMode === 'solto') return computeLineLayout(item.slideId, item.lines, w, h, measureAt, safeFrac != null ? { safeFrac: safeFrac } : undefined);
  var shift = (typeof item.txtShift === 'number') ? item.txtShift : (isFireBg(item.bg) ? LAYOUT_STYLE.fireShiftFrac : LAYOUT_STYLE.shiftUpFrac);
  var sOpts: StraightOpts = { scale: item.txtScale || 1, shift: shift, energy: !!item.energy };
  if(safeFrac != null) sOpts.safeFrac = safeFrac;
  return computeStraightLayout(item.slideId, item.lines, w, h, measureAt, sOpts);
}
