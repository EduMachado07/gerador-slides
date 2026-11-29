/* app/services/library.ts — Biblioteca de músicas na interface nova (T01 e T08).
   As regras são as da v51: importar e exportar (ui/libraryIO.js), duplicar e excluir (ui/songsList.js), enviar (ui/share.js). */
import { store } from '../../core/store';
import { stripAccents, uid } from '../../core/util';
import { defaultSeed, migrateState, onSaveStatus, openLibrary, scheduleSave } from '../../storage/library.js';
import { PACK_FILE_FORMAT, SONG_FILE_FORMAT, addImportedSong, parseSongFile, readFileText, sendSong } from '../../ui/share.js';
import { confirmDialog } from '../../ui/dialogs.js';
import { toast } from '../../ui/dom.js';
import { appDb } from '../../storage/appStorage';
import { BACKUP_KEY } from '../../storage/migrateV51';
import { fmtMB, folderNameFromTitle } from '../../core/filenames';
import type { Song } from '../../core/types';
import { bump, setUi } from '../state';

export async function initLibrary(): Promise<void> {
  onSaveStatus((t: string) => setUi({ saveText: t }));
  try {
    const saved = await openLibrary();
    store.state = (saved && Array.isArray(saved.songs)) ? saved : defaultSeed();
    migrateState();
  } catch {
    store.state = defaultSeed();
  }
  setUi({ ready: true });
}

export function allSongs(): Song[] {
  return (store.state && store.state.songs) || [];
}

/** Lista da tela Músicas: ordem por data de criação e busca no título e na letra (como a v51). */
export function listSongs(query: string, order: 'newest' | 'oldest'): Song[] {
  let sorted = allSongs().slice().sort((a, b) => {
    const ta = a.createdAt || 0, tb = b.createdAt || 0;
    return order === 'oldest' ? ta - tb : tb - ta;
  });
  const qs = stripAccents(query || '').toLowerCase().replace(/\s+/g, ' ').trim();
  if (qs) {
    sorted = sorted.filter((sg) => {
      const hay = stripAccents((sg.title || '') + ' ' + (sg.slides || []).map((sl) => (sl.lines || []).map((l) => l.text).join(' ')).join(' ')).toLowerCase();
      return hay.indexOf(qs) >= 0;
    });
  }
  return sorted;
}

export async function deleteSong(id: string): Promise<void> {
  const song = allSongs().find((s) => s.id === id);
  const ok = await confirmDialog('Excluir música', 'Tem certeza que deseja excluir “' + (song?.title || 'esta música') + '”? Essa ação não pode ser desfeita.');
  if (!ok) return;
  store.state.songs = allSongs().filter((s) => s.id !== id);
  scheduleSave();
  bump();
  toast('Música excluída.');
}

export function duplicateSong(id: string): void {
  const song = allSongs().find((s) => s.id === id);
  if (!song) return;
  const copy = JSON.parse(JSON.stringify(song));
  copy.id = uid();
  copy.createdAt = Date.now();
  copy.title = (song.title || 'Sem título') + ' (cópia)';
  copy.slides.forEach((sl: any) => { sl.id = uid(); });
  store.state.songs.push(copy);
  scheduleSave();
  bump();
  toast('Música duplicada.');
}

export function sendOne(id: string): void {
  const song = allSongs().find((s) => s.id === id);
  if (song) sendSong(song);
}

function download(name: string, blob: Blob): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = name;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}
function stamp(d = new Date()): string {
  return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
}

/** Envia várias músicas num arquivo (formato da v51 "slides-holyrics-musicas"). */
export async function sendMany(ids: string[]): Promise<void> {
  const songs = allSongs().filter((s) => ids.indexOf(s.id) >= 0);
  if (!songs.length) { toast('Marque pelo menos uma música.'); return; }
  if (songs.length === 1) { sendSong(songs[0]); return; }
  const pack = { formato: PACK_FILE_FORMAT, versao: 1, app: 'v52', exportadoEm: new Date().toISOString(),
    musicas: songs.map((sg) => { const c = JSON.parse(JSON.stringify(sg)); delete c.exportSig; return c; }) };
  const text = JSON.stringify(pack);
  const base = 'musicas-' + songs.length + '-' + stamp();
  try {
    if (navigator.share && navigator.canShare) {
      const f = new File([text], base + '.txt', { type: 'text/plain' });
      if (navigator.canShare({ files: [f] })) { await navigator.share({ files: [f], title: songs.length + ' músicas' }); return; }
    }
  } catch (err: any) {
    if (err && err.name === 'AbortError') return;
  }
  download(base + '.json', new Blob([text], { type: 'application/json' }));
  toast('Arquivo com ' + songs.length + ' músicas baixado (' + fmtMB(new Blob([text]).size) + ') — envie por WhatsApp ou e-mail.');
}

/** "Exportar backup": a biblioteca inteira no formato da v51. */
export function exportLibrary(): void {
  download('biblioteca-slides-' + stamp() + '.json', new Blob([JSON.stringify(store.state, null, 2)], { type: 'application/json' }));
}

/** "Importar": biblioteca inteira, arquivos de música ou pacote de músicas (mesmas regras da v51). */
export async function importFiles(files: File[]): Promise<void> {
  if (!files.length) return;
  const songs: any[] = [], libs: any[] = [];
  let badJson = 0;
  for (const f of files) {
    const txt = await readFileText(f);
    let data: any = null;
    try { data = JSON.parse(txt); } catch { badJson++; continue; }
    const sf = parseSongFile(data);
    if (sf) songs.push(sf);
    else if (data && data.formato === PACK_FILE_FORMAT && Array.isArray(data.musicas)) {
      data.musicas.forEach((m: any) => { if (m && Array.isArray(m.slides)) songs.push({ formato: SONG_FILE_FORMAT, musica: m }); });
    } else if (data && Array.isArray(data.songs)) libs.push(data);
  }
  if (libs.length && (songs.length || libs.length > 1)) { toast('Escolha só a biblioteca inteira OU só arquivos de música — não os dois juntos.'); return; }
  if (libs.length === 1) {
    const ok = await confirmDialog('Importar biblioteca', 'Isso substitui TODAS as músicas e cultos atuais pelos do arquivo importado. Deseja continuar?');
    if (!ok) return;
    store.state = libs[0];
    migrateState();
    scheduleSave();
    bump();
    toast('Biblioteca importada.');
    return;
  }
  if (!songs.length) { toast(files.length === 1 && badJson ? 'Arquivo inválido.' : 'Arquivo não parece ser uma biblioteca nem uma música válida.'); return; }
  let added = 0, skipped = 0, lastTitle = '';
  for (const sf of songs) {
    const title = String(sf.musica.title || 'Sem título');
    const dup = allSongs().some((sg) => String(sg.title || '').trim().toLowerCase() === title.trim().toLowerCase());
    if (dup) {
      const ok2 = await confirmDialog('Música já existe', 'Já existe "' + title + '" na sua lista. Importar mesmo assim? A nova entra como cópia; a que você já tem não muda.');
      if (!ok2) { skipped++; continue; }
      sf.musica.title = title + ' (importada)';
    }
    lastTitle = addImportedSong(sf).title; added++;
  }
  if (added) { migrateState(); scheduleSave(); bump(); }
  let msg = added === 1 ? 'Música importada: ' + lastTitle : (added ? added + ' músicas importadas.' : 'Nada importado.');
  if (skipped) msg += ' (' + skipped + ' ignorada' + (skipped > 1 ? 's' : '') + ')';
  toast(msg);
}

/** Backup JSON da migração da v51 (Etapa 2, D-041). */
export async function hasMigrationBackup(): Promise<boolean> {
  try { return !!(await appDb.settings.get(BACKUP_KEY)); } catch { return false; }
}
export async function downloadMigrationBackup(): Promise<void> {
  const bk: any = await appDb.settings.get(BACKUP_KEY);
  if (!bk || !bk.blob) { toast('Não há backup da migração neste aparelho.'); return; }
  download('backup-biblioteca-v51-' + stamp(new Date(bk.em || Date.now())) + '.json', bk.blob);
}

/** Nome da subpasta da música em "Slides prontos". */
export function songFolder(song: Song): string {
  return folderNameFromTitle(song.title || 'Sem título');
}
