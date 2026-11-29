/* core/signature.ts — Assinatura de cada vídeo (o que mudou desde a última geração).
   Código da v51 (index.html, commit ea122ef), separado em módulos e convertido para TypeScript na Etapa 1. */
import { hashStr } from './layout.js';

export interface RenderParams { res: string; fps: number; durationSec: number; speed: number }

/* ---- assinatura de cada vídeo (pra saber o que mudou desde a última geração) ---- */
export function sigReplacer(k: string, v: unknown): unknown { return (k === 'value' && typeof v === 'string' && v.length > 300) ? (v.length + ':' + v.slice(0, 120) + v.slice(-120)) : v; }
export function jobSignature(job: Record<string, unknown>, rp: RenderParams, le: { seq: boolean; pauseSec: number }, name: string): string {
  var copy = Object.assign({}, job); delete copy.orderIdx;
  var raw = JSON.stringify(copy, sigReplacer) + '|' + rp.res + '|' + rp.fps + '|' + rp.durationSec + '|' + rp.speed + '|' + (le.seq ? 's' + le.pauseSec : 'j') + '|' + name;
  return hashStr(raw).toString(36) + '.' + raw.length.toString(36);
}
