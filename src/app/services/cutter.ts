/* app/services/cutter.ts — Estado e ações da tela "Cortar vídeo" (T09, Etapa 5, função 9.1, D-063).
   O estado fica aqui, fora da tela: o corte continua e o progresso aparece de novo quando o usuário volta para a tela. */
import { alignToFrames, equalCuts, parseCutTime, parseCutTimes, timeCuts, type AlignedPart } from '../../core/cutPlan';
import { cancelCut, cutThumbs, downloadCutZip, probeCutSource, runCut } from '../../export/cutter.js';
import { bump, showToast } from '../state';

export type CutMode = 'iguais' | 'tempos';
export type PartStatus = 'fila' | 'cortando' | 'pronto' | 'erro' | 'cancelado';
export interface CutInfo { duration: number; fps: number; width: number; height: number; codec: string; frameTimes: number[]; endTime: number }
export interface CutResult { folder: string; dirName: string | null; saved: boolean; done: number; failed: number; cancelled: boolean; files: { name: string; blob: Blob }[] }

export const cut = {
  file: null as File | null,
  info: null as CutInfo | null,
  loading: false,
  error: '',
  mode: 'iguais' as CutMode,
  partSec: '30',
  timesText: '',
  thumbs: [] as (string | null)[],
  thumbKey: '',
  rows: {} as Record<number, { status: PartStatus; frac: number; error?: string }>,
  running: false,
  result: null as CutResult | null,
};

function set(p: Partial<typeof cut>): void { Object.assign(cut, p); bump(); }

function clearThumbs(): void {
  cut.thumbs.forEach((u) => { if (u) URL.revokeObjectURL(u); });
  cut.thumbs = []; cut.thumbKey = '';
}

/** Arquivo escolhido ou arrastado: lê a duração, a resolução e os quadros. */
export async function loadCutFile(file: File): Promise<void> {
  if (cut.running) return;
  clearThumbs();
  set({ file, info: null, error: '', loading: true, rows: {}, result: null });
  try {
    const info = await probeCutSource(file) as CutInfo;
    if (cut.file !== file) return;
    set({ info, loading: false });
  } catch (e) {
    if (cut.file !== file) return;
    set({ error: e instanceof Error ? e.message : String(e), loading: false });
  }
}

export function setCut(p: Partial<Pick<typeof cut, 'mode' | 'partSec' | 'timesText'>>): void {
  if (cut.running) return;
  set({ ...p, rows: {}, result: null });
}

/** Plano do corte com os campos atuais: as partes alinhadas aos quadros do arquivo ou o erro do campo. */
export function currentPlan(): { error: string | null; parts: AlignedPart[] } {
  const info = cut.info;
  if (!info) return { error: null, parts: [] };
  let r;
  if (cut.mode === 'iguais') {
    const sec = parseCutTime(cut.partSec);
    if (sec === null) return { error: 'Escreva os segundos de cada parte, por exemplo 30 ou 0:30.', parts: [] };
    r = equalCuts(info.duration, sec, info.fps);
  } else {
    const { times, invalid } = parseCutTimes(cut.timesText);
    if (invalid.length) return { error: 'Tempo que não entendi: ' + invalid.join(', '), parts: [] };
    r = timeCuts(info.duration, times, info.fps);
  }
  if (!r.ok) return { error: r.error, parts: [] };
  return { error: null, parts: alignToFrames(r.parts, info.frameTimes, info.endTime) };
}

/** Miniaturas do primeiro quadro de cada parte (só quando os cortes mudam). */
export async function refreshThumbs(parts: AlignedPart[]): Promise<void> {
  const file = cut.file;
  const key = parts.map((p) => p.trimStart).join(',');
  if (!file || !parts.length || key === cut.thumbKey) return;
  cut.thumbKey = key;
  try {
    const urls = await cutThumbs(file, parts.map((p) => p.trimStart), 160);
    if (cut.thumbKey !== key || cut.file !== file) { urls.forEach((u: string | null) => { if (u) URL.revokeObjectURL(u); }); return; }
    cut.thumbs.forEach((u) => { if (u) URL.revokeObjectURL(u); });
    set({ thumbs: urls });
  } catch { /* sem miniatura: a lista das partes continua */ }
}

/** Botão "Cortar em N partes". */
export async function startCut(): Promise<void> {
  const { parts, error } = currentPlan();
  if (cut.running || !cut.file || error || !parts.length) return;
  const rows: typeof cut.rows = {};
  parts.forEach((p) => { rows[p.index] = { status: 'fila', frac: 0 }; });
  set({ running: true, rows, result: null });
  try {
    const res = await runCut(cut.file, parts, (ev: { index: number; status: PartStatus; frac?: number; error?: string }) => {
      cut.rows = { ...cut.rows, [ev.index]: { status: ev.status, frac: ev.frac ?? cut.rows[ev.index]?.frac ?? 0, error: ev.error } };
      bump();
    }) as CutResult | null;
    set({ running: false, result: res });
    if (res) showToast(resultText(res), res.failed ? 'erro' : res.cancelled ? 'info' : 'sucesso');
  } catch (e) {
    set({ running: false });
    showToast(e instanceof Error ? e.message : String(e), 'erro');
  }
}

export function stopCut(): void { cancelCut(); }

export async function downloadZip(): Promise<void> {
  if (!cut.result || !cut.result.files.length) return;
  try { await downloadCutZip(cut.result); showToast('ZIP pronto para baixar.', 'sucesso'); }
  catch (e) { showToast('Erro ao compactar: ' + (e instanceof Error ? e.message : String(e)), 'erro'); }
}

function partes(n: number, pronta: boolean): string {
  return n === 1 ? (pronta ? '1 parte pronta' : '1 parte') : `${n} partes${pronta ? ' prontas' : ''}`;
}

/** Texto do resultado do corte. */
export function resultText(r: CutResult): string {
  const where = r.saved ? ` na pasta ${r.dirName} / ${r.folder}.` : r.done ? '. Baixe o ZIP.' : '.';
  const base = (r.cancelled ? 'Corte cancelado. ' : '') + partes(r.done, true) + where;
  return r.failed ? `${base} ${partes(r.failed, false)} com erro.` : base;
}

/** Texto do botão primário. */
export function cutButtonLabel(n: number): string { return 'Cortar em ' + partes(n, false); }
