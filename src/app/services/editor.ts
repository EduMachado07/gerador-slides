/* app/services/editor.ts — Música aberta no editor (passos Letra, Visual e Gerar).
   - A música nova recebe o Modelo da igreja (core/churchTemplate.ts).
   - O app salva sozinho (princípio 4 do docs/04): cada mudança grava a música na biblioteca, com o atraso de 400 ms da v51.
   - Desfazer e refazer: o mesmo histórico de "fotos" da v51 (ui/undo.js), até 60 passos. */
import { store } from '../../core/store';
import { uid } from '../../core/util';
import { refreshGhost } from '../../core/style';
import { buildSlidesFromLyrics } from '../../core/lyrics';
import { newSongFromTemplate, readChurchSettings } from '../../core/churchTemplate';
import { scheduleSave } from '../../storage/library.js';
import { toast } from '../../ui/dom.js';
import type { Slide, Song } from '../../core/types';
import { bump, setUi, ui } from '../state';

const UNDO_MAX = 60;
interface History { undo: string[]; redo: string[]; last: string | null; blobs: string[]; blobIds: Map<string, number>; key: string; keyAt: number }
let hist: History = fresh();
function fresh(): History { return { undo: [], redo: [], last: null, blobs: [], blobIds: new Map(), key: '', keyAt: 0 }; }

/** Música aberta (o mesmo objeto de store.editingSong, usado pelo pedido ao Claude e pelo "Montar tudo sozinho"). */
export function song(): Song | null { return store.editingSong || null; }

function snap(s: Song): string {
  return JSON.stringify(s, (_k, v) => {
    if (typeof v === 'string' && v.length > 3000) {
      let id = hist.blobIds.get(v);
      if (id === undefined) { id = hist.blobs.length; hist.blobs.push(v); hist.blobIds.set(v, id); }
      return '\u0001B' + id;
    }
    return v;
  });
}
function parse(s: string): Song {
  return JSON.parse(s, (_k, v) => (typeof v === 'string' && v.charCodeAt(0) === 1 && v.charAt(1) === 'B') ? hist.blobs[parseInt(v.slice(2), 10)] : v);
}

/** Passo do histórico. Mudanças seguidas com a mesma `key` (digitação) viram 1 passo só. */
function checkpoint(key = ''): void {
  const s = song();
  if (!s) return;
  const cur = snap(s);
  if (hist.last === null) { hist.last = cur; return; }
  if (cur === hist.last) return;
  const now = Date.now();
  const merge = key && key === hist.key && now - hist.keyAt < 1500 && hist.undo.length > 0;
  if (!merge) {
    hist.undo.push(hist.last);
    if (hist.undo.length > UNDO_MAX) hist.undo.shift();
  }
  hist.key = key; hist.keyAt = now;
  hist.last = cur;
  hist.redo = [];
}

/** A música vai para a biblioteca quando tem título ou slides (uma música vazia não entra na lista). */
function persist(): void {
  const s = song();
  if (!s) return;
  if (!String(s.title || '').trim() && !(s.slides || []).length) return;
  const i = store.state.songs.findIndex((x: Song) => x.id === s.id);
  if (i >= 0) store.state.songs[i] = s; else store.state.songs.push(s);
  scheduleSave();
}

/** Aplica uma mudança na música aberta: passo do histórico + salvamento automático + redesenho. */
export function edit(fn: (s: Song) => void, key?: string): void {
  const s = song();
  if (!s) return;
  fn(s);
  checkpoint(key);
  persist();
  bump();
}

function open(s: Song, step: 'letra' | 'visual'): void {
  store.editingSong = s;
  store.selectedSlideIndices = new Set();
  hist = fresh();
  hist.last = snap(s);
  store.autoSavedIds = new Set();
  setUi({ route: 'editor', step, selected: 0, drawer: false });
}

export function openSong(id: string): void {
  const s = store.state.songs.find((x: Song) => x.id === id);
  if (s) open(s, (s.slides || []).length ? 'visual' : 'letra');
}

export function newSong(): void {
  open(newSongFromTemplate(readChurchSettings(store.state), uid(), Date.now()), 'letra');
}

export function closeEditor(): void {
  persist();
  store.editingSong = null;
  setUi({ route: 'songs', drawer: false });
}

export function canUndo(): boolean { return hist.undo.length > 0; }
export function canRedo(): boolean { return hist.redo.length > 0; }

function replaceSong(next: Song): void {
  store.editingSong = next;
  const i = store.state.songs.findIndex((x: Song) => x.id === next.id);
  if (i >= 0) store.state.songs[i] = next;
  if (ui.selected >= next.slides.length) ui.selected = Math.max(0, next.slides.length - 1);
  persist();
  bump();
}
export function undo(): void {
  checkpoint();
  if (!hist.undo.length) { toast('Nada para desfazer.'); return; }
  const prev = hist.undo.pop()!;
  hist.redo.push(hist.last!);
  hist.last = prev; hist.key = '';
  replaceSong(parse(prev));
  toast('Desfeito.');
}
export function redo(): void {
  checkpoint();
  if (!hist.redo.length) { toast('Nada para refazer.'); return; }
  const nxt = hist.redo.pop()!;
  hist.undo.push(hist.last!);
  hist.last = nxt; hist.key = '';
  replaceSong(parse(nxt));
  toast('Refeito.');
}

/* ---- passo Letra ---- */

export function setTitle(t: string): void {
  edit((s) => {
    s.title = t;
    if (s.ghostAuto !== false) refreshGhost(s);
  }, 'title');
}

/** "Dividir em slides" (v51 btnSplitLyrics): só separa os versos, sem estilo. */
export function splitLyrics(raw: string, perSlide: number, dedupe: boolean): number {
  const slides = buildSlidesFromLyrics(raw, { perSlide, dedupe, chorusBg: null, noChorusFlag: true });
  if (!slides.length) { toast('Não encontrei versos nessa letra.'); return 0; }
  edit((s) => { s.slides = slides; });
  setUi({ selected: 0 });
  toast(slides.length + ' slide(s) criado(s) com até ' + perSlide + ' verso(s) cada — só separados, sem estilo. Use * ao redor de uma palavra pra destacar em script.');
  return slides.length;
}

/* ---- slides ---- */

export function slideText(sl: Slide): string {
  return (sl.lines || []).map((l) => l.text).filter(Boolean).join(' · ');
}

export function moveSlide(i: number, d: -1 | 1): void {
  edit((s) => {
    const j = i + d;
    if (j < 0 || j >= s.slides.length) return;
    const t = s.slides[i]; s.slides[i] = s.slides[j]; s.slides[j] = t;
  });
  setUi({ selected: Math.max(0, i + d) });
}
export function deleteSlide(i: number): void {
  edit((s) => { s.slides.splice(i, 1); });
  setUi({ selected: Math.max(0, Math.min(ui.selected, (song()?.slides.length || 1) - 1)) });
}
/** Juntar com o próximo (v51 sl-join). */
export function joinNext(i: number): void {
  edit((s) => {
    const nxt = s.slides[i + 1];
    if (!nxt || s.slides[i].semLetra || nxt.semLetra) return;
    s.slides[i].lines = s.slides[i].lines.concat(nxt.lines);
    s.slides.splice(i + 1, 1);
  });
}
/** Separar a partir da linha `li` (v51 line-split): o slide novo herda tudo do original. */
export function splitAt(i: number, li: number): void {
  edit((s) => {
    const sl = s.slides[i];
    if (!sl || li <= 0 || li >= sl.lines.length) return;
    const tail = sl.lines.splice(li);
    const novo = JSON.parse(JSON.stringify(sl));
    novo.id = uid(); novo.lines = tail;
    s.slides.splice(i + 1, 0, novo);
  });
}
/** Marcar como instrumental: insere um slide sem letra depois deste (v51 sl-addblank). */
export function addInstrumentalAfter(i: number): void {
  edit((s) => { s.slides.splice(i + 1, 0, { id: uid(), lines: [], semLetra: true, bg: null, vel: null as any }); });
}
export function addSlide(): void {
  edit((s) => { s.slides.push({ id: uid(), lines: [{ text: '', style: 'bold' }], bg: null, anim: null }); });
}
export function setLineText(i: number, li: number, text: string): void {
  edit((s) => { const l = s.slides[i]?.lines[li]; if (l) l.text = text; }, 'line' + i + ':' + li);
}
export function toggleLineStyle(i: number, li: number): void {
  edit((s) => { const l = s.slides[i]?.lines[li]; if (l) l.style = l.style === 'script' ? 'bold' : 'script'; });
}
export function addLine(i: number): void {
  edit((s) => { const sl = s.slides[i]; if (sl) sl.lines.push({ text: '', style: sl.lines.length % 2 === 0 ? 'bold' : 'script' }); });
}
export function deleteLine(i: number, li: number): void {
  edit((s) => { s.slides[i]?.lines.splice(li, 1); });
}
