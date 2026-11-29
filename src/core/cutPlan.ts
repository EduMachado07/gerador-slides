/* core/cutPlan.ts — Plano do corte de um MP4 externo em partes (Etapa 5, função 9.1, D-063).
   Regras puras, sem DOM: leitura dos tempos, partes iguais ou por tempos, encaixe no quadro e nomes dos arquivos. */
import { folderNameFromTitle, slideFileBase } from './filenames.js';

/** Parte mais curta aceita, em segundos. */
export const CUT_MIN_PART_SEC = 1;
/** Número máximo de partes: o número do arquivo tem 2 dígitos, como os slides do app. */
export const CUT_MAX_PARTS = 99;

export interface CutPart { index: number; start: number; end: number; fileName: string }
export type CutPlan = { ok: true; parts: CutPart[] } | { ok: false; error: string };

/** Lê "65", "1:05", "0:01:05" ou "1:05,5" em segundos. Devolve null para um texto que não é tempo. */
export function parseCutTime(text: unknown): number | null {
  const s = String(text ?? '').trim().replace(',', '.');
  if (!s) return null;
  const parts = s.split(':');
  if (parts.length > 3) return null;
  const last = parts.length - 1;
  let total = 0;
  for (let i = 0; i < parts.length; i++) {
    const p = parts[i];
    if (!(i === last ? /^\d+(\.\d+)?$/ : /^\d+$/).test(p)) return null;
    const v = Number(p);
    if (i > 0 && v >= 60) return null;
    total = total * 60 + v;
  }
  return total;
}

/** Lê uma lista de tempos (texto separado por linha, ";" ou espaço, ou a lista da tela). */
export function parseCutTimes(input: string | string[]): { times: number[]; invalid: string[] } {
  const items = (Array.isArray(input) ? input : [input])
    .flatMap((t) => String(t ?? '').split(/[\s;]+/))
    .filter(Boolean);
  const times: number[] = [];
  const invalid: string[] = [];
  for (const it of items) {
    const v = parseCutTime(it);
    if (v === null) invalid.push(it); else times.push(v);
  }
  return { times, invalid };
}

/** Tempo para a tela: "1:05", "1:05,5" ou "1:02:05". */
export function formatCutTime(sec: number): string {
  const tenths = Math.round(Math.max(0, sec) * 10);
  const whole = Math.floor(tenths / 10);
  const dec = tenths % 10;
  const h = Math.floor(whole / 3600);
  const m = Math.floor((whole % 3600) / 60);
  const s = whole % 60;
  const ss = String(s).padStart(2, '0') + (dec ? ',' + dec : '');
  return h ? `${h}:${String(m).padStart(2, '0')}:${ss}` : `${m}:${ss}`;
}

/** Leva o tempo para o início do quadro mais próximo. */
export function snapToFrame(sec: number, fps: number): number {
  if (!(fps > 0) || !Number.isFinite(fps)) return sec;
  return Math.round(sec * fps) / fps;
}

function build(duration: number, starts: number[]): CutPart[] {
  return starts.map((start, i) => ({
    index: i, start, end: i + 1 < starts.length ? starts[i + 1] : duration, fileName: cutPartFileName(i),
  }));
}
function checkDuration(duration: number): string | null {
  return duration > 0 && Number.isFinite(duration) ? null : 'Não consegui ler a duração do vídeo.';
}
const TOO_MANY = `O corte passa de ${CUT_MAX_PARTS} partes. Use partes maiores.`;
const TOO_SHORT = 'Cada parte precisa ter pelo menos 1 segundo.';

/** Partes de `partSec` segundos. A última parte fica com o resto; um resto menor que o mínimo junta com a parte anterior. */
export function equalCuts(duration: number, partSec: number, fps: number): CutPlan {
  const bad = checkDuration(duration);
  if (bad) return { ok: false, error: bad };
  if (!(partSec >= CUT_MIN_PART_SEC)) return { ok: false, error: TOO_SHORT };
  if (Math.ceil(duration / partSec - 1e-9) > CUT_MAX_PARTS + 1) return { ok: false, error: TOO_MANY };
  const starts: number[] = [0];
  for (let k = 1; ; k++) {
    const t = snapToFrame(k * partSec, fps);
    if (duration - t < CUT_MIN_PART_SEC - 1e-9) break;
    starts.push(t);
  }
  if (starts.length > CUT_MAX_PARTS) return { ok: false, error: TOO_MANY };
  return { ok: true, parts: build(duration, starts) };
}

/** Partes por tempos: cada tempo é o início de uma parte. A primeira parte começa em 0. */
export function timeCuts(duration: number, times: number[], fps: number): CutPlan {
  const bad = checkDuration(duration);
  if (bad) return { ok: false, error: bad };
  const late = times.find((t) => t >= duration);
  if (late !== undefined) {
    return { ok: false, error: `O tempo ${formatCutTime(late)} fica no fim ou depois do fim do vídeo (${formatCutTime(duration)}).` };
  }
  const snapped = [...new Set(times.map((t) => snapToFrame(t, fps)).filter((t) => t > 0))].sort((a, b) => a - b);
  if (!snapped.length) return { ok: false, error: 'Escreva pelo menos 1 tempo de corte depois do início do vídeo.' };
  const starts = [0, ...snapped];
  if (starts.length > CUT_MAX_PARTS) return { ok: false, error: TOO_MANY };
  const parts = build(duration, starts);
  if (parts.some((p) => p.end - p.start < CUT_MIN_PART_SEC - 1e-9)) return { ok: false, error: TOO_SHORT };
  return { ok: true, parts };
}

/** Subpasta das partes em "Slides prontos": o nome do arquivo, sem a extensão. */
export function cutFolderName(fileName: string): string {
  return folderNameFromTitle(String(fileName || '').replace(/\.[a-z0-9]{1,5}$/i, ''));
}

/** Nome do arquivo de uma parte: "01_PARTE_01.mp4". */
export function cutPartFileName(index: number): string {
  const num = String(index + 1).padStart(2, '0');
  return slideFileBase(num, 'PARTE ' + num) + '.mp4';
}

export interface AlignedPart extends CutPart { trimStart: number; trimEnd: number; frames: number }

/** Leva cada corte para o tempo exato de um quadro do arquivo (o mais próximo do tempo pedido).
   `frameTimes`: tempos de início de cada quadro no arquivo, em segundos; `endTime`: fim do último quadro.
   O fim de uma parte é o início da seguinte: nenhum quadro repete ou falta. */
export function alignToFrames(parts: CutPart[], frameTimes: number[], endTime: number): AlignedPart[] {
  const t = [...frameTimes].sort((a, b) => a - b);
  const first = t[0] ?? 0;
  const nearest = (target: number): number => {
    let lo = 0, hi = t.length - 1;
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      if (t[mid] < target) lo = mid + 1; else hi = mid;
    }
    return lo > 0 && target - t[lo - 1] <= t[lo] - target ? lo - 1 : lo;
  };
  const startIdx = parts.map((p, i) => (i === 0 ? 0 : nearest(first + p.start)));
  return parts.map((p, i) => {
    const a = startIdx[i];
    const b = i + 1 < parts.length ? startIdx[i + 1] : t.length;
    return { ...p, trimStart: t[a], trimEnd: b < t.length ? t[b] : endTime, frames: b - a };
  });
}
