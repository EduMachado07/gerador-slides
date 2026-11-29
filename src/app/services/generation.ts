/* app/services/generation.ts — Passo Gerar (T05) e fila de músicas (T01).
   A geração é a mesma da v51 (export/generate.js e export/queue.js). A interface escuta os avisos (export/genEvents.js). */
import { store } from '../../core/store';
import { onGen, setGenPreviewHost } from '../../export/genEvents.js';
import { exportResults } from '../../export/results.js';
import { cancelGeneration, runGenerate } from '../../export/generate.js';
import { downloadZip, queueRun, queueStatus, runQueue } from '../../export/queue.js';
import { FS_OK, deleteStale, pickSaveDir, saveDir as saveDirJs } from '../../export/folder.js';

/** Pasta "Slides prontos" (export/folder.js). */
export const saveDir: { handle: any; perm: string } = saveDirJs as any;
import { collectJobs, exportCfg, lineEntryBase, lineEntryOfItem, onExportCfg, renderParams } from '../../export/exportCfg.js';
import { buildProgramFromSong } from '../../core/program';
import { jobSignature } from '../../core/signature';
import { exportFileName } from '../../core/filenames';
import { exportMarks, fsKnown, fsKnownEnsure } from '../../ui/exportMarks.js';
import { exportEstimateText } from '../../export/estimate.js';
import { jobKey, jobSelected, selCounts } from '../../export/jobs.js';
import type { Song } from '../../core/types';
import { bump } from '../state';

export type RowStatus = 'fila' | 'gerando' | 'pronto' | 'erro' | 'cancelado';

export const gen = {
  busy: false,
  queue: false,
  cancelling: false,
  progress: { current: 0, total: 0, label: '' },
  status: '',
  /** Linhas da lista de progresso (1 por vídeo marcado), na ordem da geração. */
  rows: [] as { key: string; label: string; status: RowStatus; frac: number }[],
  done: false,
  made: 0,
  queueMsg: '',
  previewEl: null as HTMLElement | null,
};

let started = false;
/** Liga os avisos da geração à interface nova (1 vez). */
export function startGenerationEvents(): void {
  if (started) return;
  started = true;
  onExportCfg(() => bump());
  setGenPreviewHost((opts: { width: number; height: number }) => {
    const host = gen.previewEl;
    if (!host) return null;
    const canvas = document.createElement('canvas');
    canvas.width = opts.width; canvas.height = opts.height;
    canvas.className = 'block h-auto w-full rounded-[6px]';
    canvas.setAttribute('aria-label', 'Slide em geração');
    host.innerHTML = '';
    host.appendChild(canvas);
    return canvas;
  });
  onGen((type: string, d: any) => {
    if (type === 'busy') { gen.busy = !!d.busy; if (d.busy) gen.cancelling = false; if (d.queue) gen.queue = !!d.busy; }
    else if (type === 'cancelling') { gen.cancelling = true; gen.status = d.text; }
    else if (type === 'status') gen.status = d.text;
    else if (type === 'progress') { gen.progress = { current: d.current, total: d.total, label: d.label || '' }; markProgress(d.current, d.total); }
    else if (type === 'slideDone') markDone(jobKey(d.job));
    else if (type === 'previewClear') { if (gen.previewEl) gen.previewEl.innerHTML = ''; }
    else if (type === 'queueNow') gen.queueMsg = d.text;
    bump();
  });
}

function markProgress(current: number, total: number): void {
  if (!gen.rows.length || total <= 0 || gen.queue) return;
  const i = Math.floor(current), frac = current - i;
  gen.rows.forEach((r, k) => {
    if (r.status === 'pronto') return;
    if (k === i) { r.status = 'gerando'; r.frac = frac; }
  });
}
function markDone(key: string): void {
  const r = gen.rows.find((x) => x.key === key);
  if (r) { r.status = 'pronto'; r.frac = 1; }
}

/** Vídeos que a geração vai gravar (os marcados). */
export function plannedJobs(): any[] {
  const cj = collectJobs(store.program, exportCfg);
  return cj.bgOnly ? cj.jobs : cj.jobs.filter((j: any) => jobSelected(j));
}

function jobLabel(j: any, i: number): string {
  if (j.blankIntro) return 'Slide sem letra no início';
  if (j.noText && !j.instrumental) return 'Fundo ' + (i + 1);
  const t = (j.lines || []).map((l: any) => l.text).filter(Boolean).join(' · ');
  return (j.instrumental ? 'Instrumental' : t) || 'Slide';
}

/** "Gerar N vídeos": a geração da v51 (runGenerate) para a música preparada. */
export async function generateSong(): Promise<void> {
  const jobs = plannedJobs();
  gen.rows = jobs.map((j, i) => ({ key: jobKey(j), label: jobLabel(j, i), status: 'fila' as RowStatus, frac: 0 }));
  gen.done = false; gen.status = ''; gen.made = 0;
  bump();
  const res: any = await runGenerate({});
  gen.made = (res && res.made) || 0;
  gen.done = !!(res && !res.skip);
  const cancelled = !!(res && res.cancelled);
  gen.rows.forEach((r) => { if (r.status !== 'pronto') r.status = cancelled ? 'cancelado' : (res && res.skip ? 'fila' : 'erro'); });
  if (res && res.skip && !gen.status) gen.status = res.skip === 'nenhum slide marcado' ? 'Marque pelo menos um slide para gerar.' : 'Nada foi gerado: ' + res.skip + '.';
  bump();
}

export function cancel(): void { cancelGeneration(); }
export async function queueSongs(songs: Song[]): Promise<void> {
  gen.queueMsg = '';
  bump();
  await runQueue(songs);
  bump();
}
export function queueState(): { active: boolean; status: Record<string, { text: string }> } {
  return { active: !!queueRun.active, status: queueStatus as any };
}

export function results(): any[] { return exportResults; }
export { downloadZip, deleteStale, FS_OK };
export async function chooseSaveDir(): Promise<void> { await pickSaveDir(); bump(); }
export function staleList(): { folder: string; name: string }[] { return store.fsStale || []; }

/** Marcas "gerado", "alterado", "novo" e "já na pasta" dos slides (v51 exportMarks). Lê a pasta 1 vez, sem pedir permissão. */
export function marks(song: Song | null): Record<string, string> | null {
  if (!song) return null;
  if (fsKnown.loading === false) fsKnownEnsure(song);
  if (fsKnown.loading) setTimeout(bump, 400);
  try { return exportMarks() as any; } catch { return null; }
}
export function selectionCounts(): { on: number; total: number } { return selCounts(); }
export function estimateText(): string { try { return exportEstimateText(); } catch { return ''; } }

/** Selo "vídeos desatualizados" (T01): a música mudou depois da última geração (mesma assinatura da v51, D-045). */
export function songOutdated(song: Song): boolean {
  const st = song.exportSig && (song.exportSig as any).slides;
  if (!st) return false;
  const cfg: any = { ...exportCfg, ...((song.exportCfg as any) || {}) };
  const le0 = song.lineEntry;
  if (le0) { cfg.lineEntry = le0.mode === 'seq' ? 'seq' : 'junto'; cfg.linePause = String(typeof le0.pauseSec === 'number' ? le0.pauseSec : 0.8); }
  const cj = collectJobs(buildProgramFromSong(song), cfg);
  if (cj.bgOnly) return false;
  const rp = renderParams(cfg), le = lineEntryBase(cfg);
  return cj.jobs.some((j: any) => {
    const k = jobKey(j);
    return st[k] === undefined || st[k] !== jobSignature(j, rp, lineEntryOfItem(j, le), exportFileName(j, 'mp4', cj.numOffset));
  });
}
