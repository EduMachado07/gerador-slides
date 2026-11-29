/* app/preview/previewPlan.ts — Linha do tempo da prévia animada (T4.05, D-058).
   A prévia usa o mesmo plano do MP4 (render/slidePlan.js) com as opções da geração (export/exportCfg.js):
   velocidade, entrada das linhas, duração e loop. Só o tamanho do desenho muda (640 px de largura). */
import { computeSlidePlan } from '../../render/slidePlan.js';
import { jobOptsFor } from '../../export/exportCfg.js';
import { totalDurationMsV2 } from '../../core/timing';
import type { MeasureAt, ProgramItem } from '../../core/types';

export const PREVIEW_SIZE = 640;

export interface PreviewPlan {
  item: ProgramItem;
  size: { w: number; h: number };
  plan: { layout: any; speedMult: number; effStagger: number; lineStarts: number[]; totalMs: number };
  /** Fim da entrada da letra (ms), sem o tempo parado. */
  animEndMs: number;
}

/** Tamanho da prévia: 640 px de largura, na proporção da resolução da geração (como a prévia da v51). */
export function previewSize(res: string): { w: number; h: number } {
  const m = /^(\d+)x(\d+)$/.exec(String(res || ''));
  const rw = m ? parseInt(m[1], 10) : 1920, rh = m ? parseInt(m[2], 10) : 1200;
  return { w: PREVIEW_SIZE, h: Math.max(180, Math.round(PREVIEW_SIZE * rh / rw)) };
}

export function previewPlan(item: ProgramItem, cfg: any, measureAt: MeasureAt): PreviewPlan {
  const size = previewSize(cfg.res);
  const it: ProgramItem = cfg.loop ? { ...item, loopMs: (parseFloat(cfg.loopSec) || 8) * 1000 } : item;
  const opts = { ...jobOptsFor(it, cfg), width: size.w, height: size.h };
  const plan = computeSlidePlan(it, opts, measureAt);
  const animEndMs = it.noText ? 0 : totalDurationMsV2(it.anim, plan.layout.lines, {
    holdSec: 0, staggerMs: plan.effStagger, speedMult: plan.speedMult, seq: opts.lineSeq, pauseMs: opts.linePauseMs, reveal: it.reveal || null,
  });
  return { item: it, size, plan, animEndMs };
}

/** Tempo do vídeo que a prévia desenha depois de `elapsedMs` de reprodução (para no fim do vídeo). */
export function previewTimeAt(p: PreviewPlan, elapsedMs: number): number {
  return Math.min(Math.max(0, elapsedMs), p.plan.totalMs);
}
