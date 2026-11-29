/* render/slidePlan.js — Plano do slide: layout, começo de cada linha e duração do vídeo.
   Código da v51 (prepareSlide, index.html, commit ea122ef). Etapa 3: separado do DOM para rodar também no Web Worker.
   measureAt(text, style, size) mede o texto com a fonte do slide (canvas da thread principal ou OffscreenCanvas). */
import { LAYOUT_STYLE, computeSlideLayout } from '../core/straightLayout.js';
import { STAGGER_MS, computeLineStartsMs, totalDurationMsV2 } from '../core/timing.js';

export function computeSlidePlan(item, opts, measureAt){
  var layout = computeSlideLayout(item, opts.width, opts.height, measureAt);
  var baseSpeed = opts.speedMult || 1;
  var speedMult = (item.energy && item.layoutMode !== 'solto') ? baseSpeed * LAYOUT_STYLE.energySpeedFactor : baseSpeed;
  var effStagger = STAGGER_MS * baseSpeed;
  var planForTime = item.noText ? [] : layout.lines;      /* v45: slide sem letra não alonga o vídeo */
  var lineOpts = {staggerMs: effStagger, speedMult: speedMult, seq: !!opts.lineSeq, pauseMs: opts.linePauseMs || 0, reveal: item.reveal || null};
  var lineStarts = computeLineStartsMs(item.anim, layout.lines, lineOpts);
  var totalMs;
  if(opts.durationSec){
    var animEnd = totalDurationMsV2(item.anim, planForTime, {holdSec: 0, staggerMs: effStagger, speedMult: speedMult, seq: lineOpts.seq, pauseMs: lineOpts.pauseMs, reveal: lineOpts.reveal});
    totalMs = Math.max(opts.durationSec*1000, animEnd + 1500);
  } else {
    totalMs = totalDurationMsV2(item.anim, planForTime, {holdSec: opts.holdSec, staggerMs: effStagger, speedMult: speedMult, seq: lineOpts.seq, pauseMs: lineOpts.pauseMs, reveal: lineOpts.reveal});
  }
  if(item.loopMs) totalMs = item.loopMs;
  return { layout:layout, speedMult:speedMult, effStagger:effStagger, lineStarts:lineStarts, totalMs:totalMs };
}
