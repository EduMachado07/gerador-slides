/* core/layout.ts — Layout "solto": giro, tamanhos e posições das palavras.
   Código da v51 (index.html, commit ea122ef), separado em módulos e convertido para TypeScript na Etapa 1. */
import type { Line, PlacedWord, PlanLine, SlideLayout } from './types.js';

/** Medida do texto na v51: o layout "solto" usa (texto, estilo, tamanho); fitFontSize usa (texto, tamanho). */
type Measure = (text: string, style: string, size: number) => number;
export interface WordJitterOpts { minSizeMult?: number; maxSizeMult?: number; yJitterFrac?: number; maxRotationDeg?: number; gapFrac?: number }
export interface LineLayoutOpts { maxRotationDeg?: number; boldSizeFrac?: number; scriptSizeFrac?: number; safeFrac?: number; jitterFrac?: number; overlap?: number; wordJitter?: WordJitterOpts }

/* =========================================================================
   PURE LAYOUT/ANIMATION LOGIC (unit tested separately — see videoLogicV2.js)
   Mixed bold+script "poster" typography: whole-block rotation, per-line
   deterministic jitter/size fit, staggered per-line reveal.
   ========================================================================= */
export function hashStr(s: string | number | null | undefined): number {
  var h = 0; s = String(s||'');
  for(var i=0;i<s.length;i++){ h = (h*31 + s.charCodeAt(i))|0; }
  return h;
}
export function seededRandom(seed: number): number {
  var x = Math.sin(seed*12.9898)*43758.5453;
  return x - Math.floor(x);
}
export function fitFontSize(measureAt: (text: string, size: number) => number, text: string, maxWidth: number, startSize: number, minSize: number, step?: number): number {
  step = step||2;
  var size = startSize;
  while(size > minSize && measureAt(text, size) > maxWidth){ size -= step; }
  while(size > 4 && measureAt(text, size) > maxWidth){ size -= step; }
  return size;
}
export function computeLineYPositions(lineHeights: number[], overlapFactor: number): number[] {
  var spacings = lineHeights.map(function(hh){ return hh*overlapFactor; });
  var positions: number[] = []; var cursor = 0;
  spacings.forEach(function(sp){ positions.push(cursor + sp/2); cursor += sp; });
  var total = cursor;
  return positions.map(function(p){ return p - total/2; });
}
export function computeWordsForLine(seed: number, text: string, style: string, baseFontSize: number, measureAt: Measure, opts?: WordJitterOpts): { words: PlacedWord[]; totalWidth: number; maxFontSize: number } {
  opts = opts || {};
  var minMult = opts.minSizeMult != null ? opts.minSizeMult : 0.75;
  var maxMult = opts.maxSizeMult != null ? opts.maxSizeMult : 1.4;
  var yJitterFrac = opts.yJitterFrac != null ? opts.yJitterFrac : 0.16;
  var maxRotation = opts.maxRotationDeg != null ? opts.maxRotationDeg : 5;
  var gapFrac = opts.gapFrac != null ? opts.gapFrac : 0.28;

  var words = text.split(' ').filter(function(w){ return w.length > 0; });
  if(words.length === 0) words = [''];
  var placed: PlacedWord[] = [];
  var cursorX = 0;
  var maxFontSize = 0;

  words.forEach(function(word, i){
    var wSeed = seed + i*131.71;
    var shortWord = word.replace(/[^\p{L}]/gu, '').length <= 2;
    var effMaxMult = shortWord ? Math.min(maxMult, 1.05) : maxMult;
    var sizeMult = words.length === 1 ? 1 : (minMult + seededRandom(wSeed)*(effMaxMult-minMult));
    var fontSize = Math.max(1, Math.round(baseFontSize * sizeMult));
    maxFontSize = Math.max(maxFontSize, fontSize);
    var textWidth = measureAt(word, style, fontSize);
    var yJitter = words.length === 1 ? 0 : (seededRandom(wSeed+7.7)*2-1) * baseFontSize * yJitterFrac;
    var rotation = words.length === 1 ? 0 : (seededRandom(wSeed+13.3)*2-1) * maxRotation;
    placed.push({ text: word, fontSize: fontSize, textWidth: textWidth, xStart: cursorX, yJitter: yJitter, rotation: rotation });
    cursorX += textWidth + baseFontSize*gapFrac;
  });

  var totalWidth = cursorX - (words.length ? baseFontSize*gapFrac : 0);
  placed.forEach(function(p: PlacedWord){ p.xOffset = p.xStart - totalWidth/2 + p.textWidth/2; });
  return { words: placed, totalWidth: totalWidth, maxFontSize: maxFontSize };
}
export function fitWordJitterLine(seed: number, text: string, style: string, startBaseSize: number, minSize: number, safeWidth: number, measureAt: Measure, opts?: WordJitterOpts): { baseSize: number; layout: ReturnType<typeof computeWordsForLine> } {
  var base = startBaseSize;
  var result = computeWordsForLine(seed, text, style, base, measureAt, opts);
  var guard = 0;
  // Phase 1: shrink down to the normal readable minimum.
  while(result.totalWidth > safeWidth && base > minSize && guard < 60){
    base *= 0.94;
    result = computeWordsForLine(seed, text, style, base, measureAt, opts);
    guard++;
  }
  // Phase 2: emergency shrink below the normal minimum -- an unusually long
  // line must still always fit inside the frame, even if that means going
  // smaller than we'd normally allow (mirrors fitFontSize's safety net).
  guard = 0;
  while(result.totalWidth > safeWidth && base > 4 && guard < 60){
    base *= 0.94;
    result = computeWordsForLine(seed, text, style, base, measureAt, opts);
    guard++;
  }
  return { baseSize: base, layout: result };
}
export function computeLineLayout(slideId: string, lines: Line[], w: number, h: number, measureAt: Measure, opts?: LineLayoutOpts): SlideLayout {
  opts = opts || {};
  var seed = hashStr(slideId);
  var maxRotation = opts.maxRotationDeg != null ? opts.maxRotationDeg : 5;
  var rotationDeg = (seededRandom(seed)*2-1) * maxRotation;
  var boldBaseSize = Math.round(h * (opts.boldSizeFrac || 0.105));
  var scriptBaseSize = Math.round(h * (opts.scriptSizeFrac || 0.13));
  var safeFrac = opts.safeFrac != null ? opts.safeFrac : 0.88;
  var minSize = Math.round(h*0.035);
  var jitterFrac = opts.jitterFrac != null ? opts.jitterFrac : 0.08;
  var overlap = opts.overlap != null ? opts.overlap : 0.92;

  var planLines: PlanLine[] = lines.map(function(line, i){
    var isScript = line.style === 'script';
    var text = isScript ? line.text : String(line.text||'').toUpperCase();
    var baseSize = isScript ? scriptBaseSize : boldBaseSize;
    var fullWidth = w * safeFrac;
    var fitted = fitWordJitterLine(seed+(i+1)*53.7, text, line.style, baseSize, minSize, fullWidth, measureAt, opts!.wordJitter);
    var fittedSize = fitted.baseSize;
    var wordLayout = fitted.layout;
    var actualTextWidth = wordLayout.totalWidth;
    var jitterSeed = seed + (i+1)*97.31;
    var rawOffsetFrac = (seededRandom(jitterSeed)*2-1) * jitterFrac;
    var maxOffsetAbs = Math.max(0, (fullWidth - actualTextWidth) / (2*w));
    var xOffsetFrac = Math.max(-maxOffsetAbs, Math.min(maxOffsetAbs, rawOffsetFrac));
    return {
      text: text, style: isScript ? 'script' : 'bold',
      fontSize: fittedSize, lineHeight: fittedSize*(isScript?1.05:1.0),
      xOffsetFrac: xOffsetFrac, words: wordLayout.words
    };
  });
  var lineHeights = planLines.map(function(l){ return l.lineHeight; });
  var yPositions = computeLineYPositions(lineHeights, overlap);
  return { rotationDeg: rotationDeg, lines: planLines, yPositions: yPositions };
}
