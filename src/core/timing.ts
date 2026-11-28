/* core/timing.ts — Tempos das animações de entrada.
   Código da v51 (index.html, commit ea122ef), separado em módulos e convertido para TypeScript na Etapa 1. */
import { OV_DUR_MS } from './straightLayout.js';
import type { TimedLine, TimingOpts } from './types.js';

/* v48 — animações "em bloco" (fade, slideup + as novas) e como elas aparecem.
   fade/slideup sem escolha explícita seguem EXATAMENTE como sempre foram; as novas entram uma palavra de cada vez por padrão. */
export var BLOCK_DUR: Record<string, number> = { fade:700, slideup:700, zoom:650, foco:800, impacto:520, esquerda:700 };
export var REVEAL_WORD_MS = 260, REVEAL_LINE_MS = 520, LETRAS_MS = 42, LETRAS_FADE_MS = 320;
export function revealMode(animType: string, reveal?: string | null): string | null {
  if(!BLOCK_DUR[animType]) return null;                                  /* typewriter, word, letras já entram aos poucos */
  if(reveal === 'palavra' || reveal === 'linha' || reveal === 'tudo') return reveal;
  return (animType === 'fade' || animType === 'slideup') ? null : 'palavra';
}
export function wordCountOf(text: unknown): number { return String(text || '').split(' ').filter(function(w){ return w.length > 0; }).length; }
export function lineAnimDurationMs(animType: string, text: string, opts?: TimingOpts): number {
  opts = opts || {};
  var speedMult = opts.speedMult || 1;
  if(animType==='typewriter') return text.length*(opts.msPerChar||32)*speedMult;
  if(animType==='letras') return (Math.max(0, String(text).replace(/\s+/g, '').length - 1) * LETRAS_MS + LETRAS_FADE_MS) * speedMult;
  var rmD = revealMode(animType, opts.reveal);
  if(rmD) return (BLOCK_DUR[animType] + (rmD === 'palavra' ? Math.max(0, wordCountOf(text) - 1) * REVEAL_WORD_MS : 0)) * speedMult;
  if(animType==='word'){
    var wc = text.split(' ').filter(function(w){return w.length>0;}).length;
    return (Math.max(0,wc-1)*(opts.msPerWord||110) + (opts.fadeDurMs||450))*speedMult;
  }
  return (opts.animDurMs || 700)*speedMult;
}
/* v45 — instante (ms) em que cada linha COMEÇA a entrar.
   Junto (padrão, como sempre foi): uma atrás da outra com intervalo fixo (staggerMs).
   Em seguida (opts.seq): a próxima só começa quando a anterior terminou de entrar + a pausa (opts.pauseMs). */
export function computeLineStartsMs(animType: string, planLines: TimedLine[], opts?: TimingOpts): number[] {
  opts = opts || {};
  var n = planLines.length, starts: number[] = new Array(n), i: number;
  if(n && planLines[0].ov){                       /* v48: palavra gigante — uma palavra de cada vez, na ordem (rank) escolhida */
    for(i = 0; i < n; i++) starts[i] = (planLines[i].ov!.rank || 0) * (planLines[i].ov!.stepMs || OV_DUR_MS) * (opts.speedMult || 1);
    return starts;
  }
  if(animType === 'letras' && !opts.seq){ opts = Object.assign({}, opts, {seq: true, pauseMs: Math.round(160 * (opts.speedMult || 1))}); }   /* letra por letra: uma linha de cada vez */
  var rmS = revealMode(animType, opts.reveal);
  if(rmS){                                          /* v48: como aparece — tudo | linha | palavra */
    var smS = opts.speedMult || 1, pauseS = opts.seq ? (opts.pauseMs || 0) : 0, tS = 0;
    for(i = 0; i < n; i++){
      starts[i] = rmS === 'tudo' ? 0 : tS;
      if(rmS === 'palavra') tS += wordCountOf(planLines[i].text) * REVEAL_WORD_MS * smS + pauseS;
      else if(rmS === 'linha') tS += opts.seq ? lineAnimDurationMs(animType, planLines[i].text, opts) + pauseS : Math.max(opts.staggerMs != null ? opts.staggerMs : 150, REVEAL_LINE_MS * smS);
    }
    return starts;
  }
  if(opts.seq){
    var pause = opts.pauseMs || 0, t = 0;
    for(i = 0; i < n; i++){ starts[i] = t; t += lineAnimDurationMs(animType, planLines[i].text, opts) + pause; }
  } else {
    var st = opts.staggerMs != null ? opts.staggerMs : 150;
    for(i = 0; i < n; i++) starts[i] = i * st;
  }
  return starts;
}
export function totalDurationMsV2(animType: string, planLines: TimedLine[], opts?: TimingOpts): number {
  opts = opts || {};
  var holdMs = (opts.holdSec != null ? opts.holdSec : 14) * 1000;
  var starts = computeLineStartsMs(animType, planLines, opts);
  var maxEnd = 0;
  planLines.forEach(function(l,i){
    var dur = l.ov ? OV_DUR_MS * (opts.speedMult || 1) : lineAnimDurationMs(animType, l.text, opts);
    var end = starts[i] + dur;
    if(end>maxEnd) maxEnd = end;
  });
  return maxEnd + holdMs;
}
/* Intervalo padrão entre as linhas (modo "junto"), em ms. */
export var STAGGER_MS = 150;
