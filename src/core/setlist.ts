/* core/setlist.ts — Repertório do culto (Etapa 5, função 9.2, D-064). Regras puras, sem DOM.
   - O repertório tem data, nome opcional e a lista ordenada dos ids das músicas.
   - Cada mudança devolve um objeto novo, com a data da versão (`updatedAt`).
   - Uma exclusão vira marca (`excluido`), como nas músicas da pasta do grupo: o repertório não volta pelo outro PC. */
import { songFileName } from './sync.js';

export interface Setlist {
  id: string;
  /** Data do culto: AAAA-MM-DD. */
  data: string;
  nome: string;
  /** Ids das músicas, na ordem do culto. */
  musicas: string[];
  updatedAt: number;
  excluido?: boolean;
}

export const SETLIST_FILE_FORMAT = 'slides-holyrics-repertorio';
/** Subpasta dos repertórios na pasta do grupo. */
export const SETLIST_DIR = 'repertorios';

export function isValidSetlistDate(d: unknown): d is string {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(d ?? ''));
  if (!m) return false;
  const y = +m[1], mo = +m[2], day = +m[3];
  const dt = new Date(Date.UTC(y, mo - 1, day));
  return dt.getUTCFullYear() === y && dt.getUTCMonth() === mo - 1 && dt.getUTCDate() === day;
}

export function newSetlist(id: string, data: string, now: number, nome = ''): Setlist {
  if (!isValidSetlistDate(data)) throw new Error('Escolha uma data válida para o repertório.');
  return { id, data, nome: nome.trim(), musicas: [], updatedAt: now };
}

export function renameSetlist(s: Setlist, nome: string, now: number): Setlist {
  return { ...s, nome: String(nome).trim(), updatedAt: now };
}

export function setSetlistDate(s: Setlist, data: string, now: number): Setlist {
  return isValidSetlistDate(data) ? { ...s, data, updatedAt: now } : s;
}

/** Adiciona no fim. Uma música que já está no repertório não entra de novo. */
export function addSongToSetlist(s: Setlist, songId: string, now: number): Setlist {
  return s.musicas.includes(songId) ? s : { ...s, musicas: [...s.musicas, songId], updatedAt: now };
}

export function removeSongAt(s: Setlist, index: number, now: number): Setlist {
  if (index < 0 || index >= s.musicas.length) return s;
  return { ...s, musicas: s.musicas.filter((_, i) => i !== index), updatedAt: now };
}

/** Muda a música da posição `from` para a posição `to`. */
export function moveSong(s: Setlist, from: number, to: number, now: number): Setlist {
  const n = s.musicas.length;
  if (from < 0 || from >= n || to < 0 || to >= n || from === to) return s;
  const list = [...s.musicas];
  const [id] = list.splice(from, 1);
  list.splice(to, 0, id);
  return { ...s, musicas: list, updatedAt: now };
}

export function deleteSetlist(s: Setlist, now: number): Setlist {
  return { id: s.id, data: s.data, nome: s.nome, musicas: [], updatedAt: now, excluido: true };
}

/** Repertórios para a tela: sem os excluídos, do mais novo para o mais antigo. */
export function visibleSetlists(list: Setlist[]): Setlist[] {
  return list.filter((s) => !s.excluido).sort((a, b) => (a.data === b.data ? b.updatedAt - a.updatedAt : a.data < b.data ? 1 : -1));
}

const WEEKDAYS = ['domingo', 'segunda-feira', 'terça-feira', 'quarta-feira', 'quinta-feira', 'sexta-feira', 'sábado'];

/** "domingo, 29/11/2026". */
export function formatSetlistDate(data: string): string {
  if (!isValidSetlistDate(data)) return data;
  const [y, m, d] = data.split('-').map(Number);
  const wd = WEEKDAYS[new Date(Date.UTC(y, m - 1, d)).getUTCDay()];
  return `${wd}, ${data.slice(8, 10)}/${data.slice(5, 7)}/${data.slice(0, 4)}`;
}

export function setlistTitle(s: Setlist): string {
  return s.nome || 'Culto de ' + formatSetlistDate(s.data);
}

/** Músicas do repertório, na ordem. `missing`: músicas que saíram da biblioteca. */
export function resolveSetlistSongs<T extends { id: string }>(s: Setlist, songs: T[]): { songs: T[]; missing: number } {
  const byId = new Map(songs.map((x) => [x.id, x]));
  const out: T[] = [];
  let missing = 0;
  for (const id of s.musicas) {
    const sg = byId.get(id);
    if (sg) out.push(sg); else missing++;
  }
  return { songs: out, missing };
}

function sanitize(raw: any): Setlist | null {
  if (!raw || typeof raw !== 'object' || typeof raw.id !== 'string' || !raw.id || !isValidSetlistDate(raw.data)) return null;
  const s: Setlist = {
    id: raw.id, data: raw.data, nome: typeof raw.nome === 'string' ? raw.nome : '',
    musicas: Array.isArray(raw.musicas) ? raw.musicas.filter((x: unknown) => typeof x === 'string') : [],
    updatedAt: typeof raw.updatedAt === 'number' ? raw.updatedAt : 0,
  };
  if (raw.excluido === true) { s.excluido = true; s.musicas = []; }
  return s;
}

/** Repertórios do estado da biblioteca (campo `repertorios` do registro `meta`). Itens inválidos saem. */
export function readSetlists(state: { repertorios?: unknown; [k: string]: unknown } | null | undefined): Setlist[] {
  const raw = state && state.repertorios;
  return Array.isArray(raw) ? raw.map(sanitize).filter((s): s is Setlist => !!s) : [];
}

export interface SetlistFile {
  formato: string;
  versao: number;
  id: string;
  updatedAt: number;
  excluido?: boolean;
  repertorio?: { data: string; nome: string; musicas: string[] };
}

export function toSetlistFile(s: Setlist): SetlistFile {
  const f: SetlistFile = { formato: SETLIST_FILE_FORMAT, versao: 1, id: s.id, updatedAt: s.updatedAt };
  if (s.excluido) f.excluido = true;
  else f.repertorio = { data: s.data, nome: s.nome, musicas: [...s.musicas] };
  return f;
}

export function parseSetlistFile(f: any): Setlist | null {
  if (!f || f.formato !== SETLIST_FILE_FORMAT || typeof f.id !== 'string' || typeof f.updatedAt !== 'number') return null;
  if (f.excluido === true) return sanitize({ id: f.id, data: f.repertorio?.data ?? '2000-01-01', nome: '', updatedAt: f.updatedAt, excluido: true });
  return sanitize({ ...(f.repertorio || {}), id: f.id, updatedAt: f.updatedAt });
}

/** Assinatura do conteúdo, para a regra de sincronização (core/sync.ts). */
export function setlistSig(s: Setlist): string {
  return s.excluido ? '#excluido' : JSON.stringify([s.data, s.nome, s.musicas]);
}

export function setlistFileName(id: string): string { return songFileName(id); }
