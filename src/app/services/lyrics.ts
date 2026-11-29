/* app/services/lyrics.ts — Busca de letra nas 3 fontes (passo Letra, T02).
   Mesma busca progressiva da v51 (integrations/lyrics/search.js), sem mexer na tela:
   rodada 1 LRCLIB + lyrics.ovh; rodada 2 mais sugestões; rodada 3 Vagalume (só com a chave do usuário).
   Cada fonte deixa um diagnóstico (store.lyricsDiag), mostrado quando nada é encontrado. */
import { store } from '../../core/store';
import { normKey } from '../../core/lyrics';
import { getJsonTO, lrclibPlain, lrclibSearch, lyricsDiagSet } from '../../integrations/lyrics/sources.js';
import { cleanTitleForLyricsLookup, tryFetchLyrics, tryFetchLyricsVagalume } from '../../integrations/lyrics/apply.js';
import { bump } from '../state';

export interface LyricsItem { title: string; artist: string; album: string; source: string; lyrics: string }

export const search = {
  id: 0,
  term: '',
  items: [] as LyricsItem[],
  keys: {} as Record<string, boolean>,
  stage: 1,
  ovhList: null as any[] | null,
  running: 0,
  started: false,
};

function lineCount(t: string): number { return String(t || '').split(/\r?\n/).filter((l) => l.trim()).length; }
function alive(sid: number): boolean { return search.id === sid; }
export function lastStage(): number { return (store.state.vagalumeApiKey || '').trim() ? 3 : 2; }
function cleanTerm(term: string): string {
  return String(term || '').replace(/[([][^)\]]*[)\]]/g, ' ')
    .replace(/\b(playback|ao vivo|live|official|oficial|audio|áudio|clipe|letra|lyrics|karaok[eê])\b/gi, ' ')
    .replace(/\s{2,}/g, ' ').trim();
}

export function resetSearch(): void {
  search.id++; search.items = []; search.keys = {}; search.stage = 1; search.ovhList = null; search.running = 0; search.started = false;
  bump();
}

/** Diagnóstico de cada fonte ("LRCLIB — sem resultado"...). */
export function diagList(): string[] {
  const d = store.lyricsDiag || {};
  return Object.keys(d).map((k) => k + ' — ' + d[k]);
}

function track(sid: number, p: Promise<unknown>): void {
  search.running++;
  bump();
  Promise.resolve(p).catch((e) => lyricsDiagSet('app', String((e && e.message) || e))).then(() => {
    if (!alive(sid)) return;
    search.running = Math.max(0, search.running - 1);
    bump();
  });
}
function addItem(sid: number, it: LyricsItem): void {
  if (!alive(sid) || lineCount(it.lyrics) < 3) return;
  const k = normKey(String(it.artist || '') + ' ' + cleanTitleForLyricsLookup(it.title));
  if (search.keys[k]) return;
  search.keys[k] = true;
  search.items.push(it);
  bump();
}
async function lrclib(sid: number, params: string): Promise<void> {
  const arr = await lrclibSearch(params);
  if (!alive(sid)) return;
  arr.forEach((r: any) => {
    const t = lrclibPlain(r);
    if (t) addItem(sid, { title: r.trackName || r.name || '(sem título)', artist: r.artistName || '', album: r.albumName || '', source: 'LRCLIB', lyrics: t });
  });
}
async function ovhList(sid: number, term: string): Promise<any[]> {
  if (search.ovhList) return search.ovhList;
  const sug = await getJsonTO('https://api.lyrics.ovh/suggest/' + encodeURIComponent(term), 12000, 'lyrics.ovh');
  const list = ((sug && sug.data) || []).filter((t: any) => (t.title || t.title_short) && t.artist && t.artist.name);
  if (alive(sid)) search.ovhList = list;
  return list;
}
async function ovhProbe(sid: number, term: string, from: number, to: number): Promise<void> {
  const list = (await ovhList(sid, term)).slice(from, to);
  let pos = 0;
  async function worker() {
    while (alive(sid) && pos < list.length) {
      const tr = list[pos++];
      const title = tr.title || tr.title_short, artist = tr.artist.name;
      const cands = [title], cl = cleanTitleForLyricsLookup(title);
      if (cl && cl !== title) cands.push(cl);
      for (let c = 0; c < cands.length && alive(sid); c++) {
        const lyr = await tryFetchLyrics(artist, cands[c]);
        if (lyr && lineCount(lyr) >= 3) {
          addItem(sid, { title, artist, album: (tr.album && tr.album.title) || '', source: 'lyrics.ovh', lyrics: lyr });
          break;
        }
      }
    }
  }
  await Promise.all([worker(), worker(), worker(), worker()]);
}
async function vagalume(sid: number, term: string, key: string): Promise<void> {
  const list = (await ovhList(sid, term)).slice(0, 8);
  for (let j = 0; j < list.length && alive(sid); j++) {
    const tr = list[j];
    try {
      const vr = await tryFetchLyricsVagalume(tr.artist.name, tr.title || tr.title_short, key);
      if (vr && vr.text) addItem(sid, { title: tr.title || tr.title_short, artist: tr.artist.name, album: '', source: 'Vagalume', lyrics: vr.text });
    } catch { lyricsDiagSet('Vagalume', 'sem conexão com essa fonte'); }
  }
}
function runStage(sid: number, stage: number, term: string): void {
  const key = (store.state.vagalumeApiKey || '').trim();
  if (stage === 1) {
    track(sid, lrclib(sid, 'q=' + encodeURIComponent(term)));
    track(sid, ovhProbe(sid, term, 0, 12));
  } else if (stage === 2) {
    const cl = cleanTerm(term);
    track(sid, ovhProbe(sid, term, 12, 25));
    track(sid, lrclib(sid, 'track_name=' + encodeURIComponent(term)));
    if (cl && cl !== term) track(sid, lrclib(sid, 'q=' + encodeURIComponent(cl)));
  } else if (stage === 3 && key) {
    track(sid, vagalume(sid, term, key));
  }
}

/** Começa uma busca nova (a anterior para). */
export function runLyricsSearch(term: string): void {
  term = (term || '').trim();
  if (!term) return;
  resetSearch();
  store.lyricsDiag = {};
  search.term = term;
  search.started = true;
  runStage(search.id, 1, term);
  bump();
}
/** "Continuar pesquisando": próxima rodada. */
export function searchMore(): void {
  if (search.stage >= lastStage()) return;
  search.stage++;
  runStage(search.id, search.stage, search.term);
  bump();
}
/** A pessoa escolheu uma letra: a busca para. */
export function pickResult(i: number): LyricsItem | null {
  const it = search.items[i];
  if (!it) return null;
  search.id++; search.running = 0;
  bump();
  return it;
}
export function googleUrl(term: string): string {
  return 'https://www.google.com/search?q=' + encodeURIComponent((term || '') + ' letra');
}
