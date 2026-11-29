/* app/services/setlists.ts — Repertórios do culto na biblioteca (T06, Etapa 5, função 9.2, D-064).
   Os repertórios ficam no estado da biblioteca, no campo `repertorios` (registro `meta`, como o modelo da igreja: D-055).
   "Gerar repertório" usa a fila da v51 (export/queue.js): uma música depois da outra, cada uma na sua subpasta. */
import { store } from '../../core/store';
import { uid } from '../../core/util';
import { deleteSetlist, newSetlist, readSetlists, resolveSetlistSongs, setlistTitle, visibleSetlists, type Setlist } from '../../core/setlist';
import { downloadZip, loadSongForExport, queueSongSlides } from '../../export/queue.js';
import { runGenerate } from '../../export/generate.js';
import { clearExportResults, exportResults } from '../../export/results.js';
import { FS_OK, shareSongVideos } from '../../export/folder.js';
import { folderNameFromTitle } from '../../core/filenames';
import { scheduleSave } from '../../storage/library.js';
import { askConfirm, bump, showToast } from '../state';
import { gen, queueSongs, queueState, saveDir } from './generation';

export const setlistUi = { openId: null as string | null, runId: null as string | null };

function write(list: Setlist[]): void {
  (store.state as any).repertorios = list;
  scheduleSave();
  bump();
}

export function allSetlists(): Setlist[] { return readSetlists(store.state as any); }
export function shownSetlists(): Setlist[] { return visibleSetlists(allSetlists()); }
export function openSetlist(): Setlist | null {
  return shownSetlists().find((s) => s.id === setlistUi.openId) || null;
}
export function selectSetlist(id: string | null): void { setlistUi.openId = id; bump(); }

/** Data padrão: o próximo domingo (hoje, se hoje é domingo), na hora local. */
export function nextSunday(today = new Date()): string {
  const d = new Date(today.getFullYear(), today.getMonth(), today.getDate() + ((7 - today.getDay()) % 7));
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

/** Botão "Novo repertório". */
export function createSetlist(): void {
  const s = newSetlist(uid(), nextSunday(), Date.now());
  setlistUi.openId = s.id;
  write([...allSetlists(), s]);
}

export function saveSetlist(s: Setlist): void {
  write(allSetlists().map((x) => (x.id === s.id ? s : x)));
}

/** Botão "Excluir repertório": as músicas e os vídeos não mudam. */
export async function removeSetlist(s: Setlist): Promise<void> {
  const ok = await askConfirm('Excluir repertório?', `Vou excluir o repertório “${setlistTitle(s)}”. As músicas e os vídeos não mudam.`);
  if (!ok) return;
  if (setlistUi.openId === s.id) setlistUi.openId = null;
  write(allSetlists().map((x) => (x.id === s.id ? deleteSetlist(x, Date.now()) : x)));
}

export function setlistSongs(s: Setlist): { songs: any[]; missing: number } {
  return resolveSetlistSongs(s, (store.state.songs || []) as any[]);
}

/** Botão "Gerar repertório": todas as músicas do repertório pela fila, na ordem do culto. */
export async function generateSetlist(s: Setlist): Promise<void> {
  if (queueState().active) return;
  if (!FS_OK) { showToast(PHONE_SETLIST_MSG); return; }
  const { songs } = setlistSongs(s);
  const sel = songs.filter((sg) => queueSongSlides(sg) > 0);
  if (!sel.length) { showToast('Nenhuma música do repertório tem slides com letra.'); return; }
  if (!saveDir.handle) { showToast('Para gerar o repertório, escolha antes a pasta "Slides prontos" (cartão ao lado).'); return; }
  setlistUi.runId = s.id;
  bump();
  await queueSongs(sel);
}

/** Estado da geração do repertório aberto: estado de cada música e a mensagem final da fila. */
export function setlistRun(s: Setlist): { active: boolean; status: Record<string, { text: string }>; message: string } {
  const q = queueState();
  const mine = setlistUi.runId === s.id;
  return { active: q.active, status: mine ? q.status : {}, message: mine && !q.active ? gen.queueMsg : '' };
}

/* ---- iPhone e navegadores sem pasta (D-068): 1 música por vez, "Gerar" e depois "Salvar em Arquivos" ----
   O iOS só abre a folha de compartilhar logo depois de um toque. Por isso são 2 botões: a geração demora. */
export const PHONE_SETLIST_MSG = 'Neste aparelho, gere e salve uma música por vez, no cartão “Salvar no aparelho”.';
export type PhoneStatus = 'gerando' | 'pronto' | 'salvo' | 'erro';
export const phoneRun = { state: {} as Record<string, { status: PhoneStatus; text: string }> };

function songVideos(song: any): any[] {
  const folder = folderNameFromTitle(song.title || 'Sem título');
  return exportResults.filter((r: any) => r.blob && r.folder === folder);
}
function setPhone(id: string, status: PhoneStatus, text: string): void { phoneRun.state[id] = { status, text }; bump(); }

/** Botão "Gerar" da música: a geração da v51 sem pasta. Os vídeos ficam na memória até "Salvar em Arquivos". */
export async function generateSetlistSong(s: Setlist, song: any): Promise<void> {
  if (gen.busy || queueState().active) return;
  if (queueSongSlides(song) <= 0) { showToast('Essa música não tem slides com letra.'); return; }
  /* A geração nova limpa os vídeos da memória: as músicas que estavam prontas voltam para "Gerar". */
  Object.keys(phoneRun.state).forEach((k) => { if (phoneRun.state[k].status === 'pronto') delete phoneRun.state[k]; });
  setlistUi.runId = s.id;
  setPhone(song.id, 'gerando', '▶ gerando…');
  let res: any;
  try { loadSongForExport(song); res = await runGenerate({}); } catch (e: any) { res = { error: (e && e.message) || String(e) }; }
  const n = songVideos(song).length;
  if (res && res.cancelled) { if (n) setPhone(song.id, 'pronto', '⏹ cancelada · ' + n + ' vídeo(s) pronto(s)'); else { delete phoneRun.state[song.id]; bump(); } }
  else if (res && res.skip) setPhone(song.id, 'erro', '⏭ pulada: ' + res.skip);
  else if (res && res.error) setPhone(song.id, 'erro', '⚠ erro: ' + res.error);
  else if (n > 0) setPhone(song.id, 'pronto', '✓ ' + n + (n === 1 ? ' vídeo pronto' : ' vídeos prontos') + '. Toque em “Salvar em Arquivos”.');
  else setPhone(song.id, 'erro', '⚠ nenhum vídeo ficou pronto');
}

/** Botão "Salvar em Arquivos": manda os MP4 da música para a folha de compartilhar. Sem suporte: o ZIP de antes. */
export async function saveSetlistSong(song: any): Promise<void> {
  const items = songVideos(song);
  if (!items.length) { showToast('Gere os vídeos desta música primeiro.'); return; }
  let r: string;
  try { r = await shareSongVideos(items, song.title || 'Vídeos'); } catch (e: any) {
    showToast('Não consegui abrir o compartilhar: ' + ((e && e.message) || e) + '. Toque de novo em “Salvar em Arquivos”.');
    return;
  }
  if (r === 'unsupported') { await downloadZip(); return; }
  if (r !== 'shared') return;
  clearExportResults();
  setPhone(song.id, 'salvo', '✓ ' + items.length + (items.length === 1 ? ' vídeo enviado' : ' vídeos enviados') + ' para Arquivos');
}
