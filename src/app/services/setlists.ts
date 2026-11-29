/* app/services/setlists.ts — Repertórios do culto na biblioteca (T06, Etapa 5, função 9.2, D-064).
   Os repertórios ficam no estado da biblioteca, no campo `repertorios` (registro `meta`, como o modelo da igreja: D-055).
   "Gerar repertório" usa a fila da v51 (export/queue.js): uma música depois da outra, cada uma na sua subpasta. */
import { store } from '../../core/store';
import { uid } from '../../core/util';
import { deleteSetlist, newSetlist, readSetlists, resolveSetlistSongs, setlistTitle, visibleSetlists, type Setlist } from '../../core/setlist';
import { queueSongSlides } from '../../export/queue.js';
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
