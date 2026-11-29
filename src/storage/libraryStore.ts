/* storage/libraryStore.ts — Biblioteca gravada por música (Etapa 2, D-010 e D-039).
   O estado em memória continua no formato da v51: { songs: [...], ...configurações }, com mídia em data URL.
   A gravação compara cada música com a última versão gravada e grava só as que mudaram. */
import { collectDataUrls, mediaIdsOf, replaceDataUrls, restoreDataUrls } from '../core/mediaRefs.js';
import { DELETED_SIG } from '../core/sync.js';
import { dataUrlToMedia, hashDataUrl, mediaToDataUrl } from './mediaCodec.js';
import type { LibraryDb, MediaRecord, SongRecord } from './libraryDb.js';

export interface SaveResult {
  /** Músicas novas ou alteradas. */
  changed: string[];
  /** Músicas excluídas (gravadas com a marca de exclusão). */
  removed: string[];
}

interface Known {
  sig: string;
  refs: Set<string>;
  updatedAt: number;
  baseUpdatedAt: number | null;
  deleted: boolean;
}

interface SavePlan extends SaveResult {
  media: MediaRecord[];
  songs: SongRecord[];
  gc: string[];
  order?: string[];
  meta?: Record<string, unknown>;
  known: Map<string, Known>;
  urls: Map<string, string>;
  orderSig: string;
  metaSig: string;
}

export interface LibraryStoreOptions {
  /** Relógio (ms). Os testes trocam o relógio. */
  now?: () => number;
}

function knownOf(rec: SongRecord): Known {
  return {
    sig: rec.deleted ? DELETED_SIG : JSON.stringify(rec.song),
    refs: rec.deleted ? new Set() : mediaIdsOf(rec.song),
    updatedAt: rec.updatedAt,
    baseUpdatedAt: rec.baseUpdatedAt ?? null,
    deleted: !!rec.deleted,
  };
}

function metaOf(state: any): Record<string, unknown> {
  const meta: Record<string, unknown> = {};
  for (const k in state) if (k !== 'songs') meta[k] = state[k];
  return meta;
}

export class LibraryStore {
  private known = new Map<string, Known>();
  /** Data URL → id da mídia, e o contrário. Só mídias que estão no banco. */
  private urlToId = new Map<string, string>();
  private idToUrl = new Map<string, string>();
  private orderSig: string | null = null;
  private metaSig: string | null = null;
  private primed = false;
  private queue: Promise<unknown> = Promise.resolve();
  private now: () => number;

  constructor(readonly db: LibraryDb, opts: LibraryStoreOptions = {}) {
    this.now = opts.now || Date.now;
  }

  /** Põe uma tarefa na fila: gravações e mudanças vindas da pasta não se misturam. */
  private enqueue<T>(job: () => Promise<T>): Promise<T> {
    const run = this.queue.then(job, job);
    this.queue = run.catch(() => {});
    return run;
  }

  /** Lê a biblioteca no formato da v51. Devolve null quando o banco não tem biblioteca. */
  load(): Promise<any | null> {
    return this.enqueue(async () => {
      const [order, meta, records, media] = await Promise.all([
        this.db.settings.get('order') as Promise<string[] | undefined>,
        this.db.settings.get('meta') as Promise<Record<string, unknown> | undefined>,
        this.db.songs.toArray(),
        this.db.media.toArray(),
      ]);
      this.known.clear(); this.urlToId.clear(); this.idToUrl.clear();
      for (const m of media) this.remember(m.id, await mediaToDataUrl(m.prefix, m.blob));
      for (const r of records) this.known.set(r.id, knownOf(r));
      this.orderSig = order ? JSON.stringify(order) : null;
      this.metaSig = meta ? JSON.stringify(meta) : null;
      this.primed = true;
      if (!order && !records.length) return null;

      const byId = new Map(records.map((r) => [r.id, r]));
      const ids = (order || []).filter((id) => byId.has(id));
      const inOrder = new Set(ids);
      const extra = records.filter((r) => !inOrder.has(r.id)).sort((a, b) => a.updatedAt - b.updatedAt).map((r) => r.id);
      const songs = [...ids, ...extra].map((id) => byId.get(id)!).filter((r) => !r.deleted)
        .map((r) => restoreDataUrls(r.song, (id) => this.idToUrl.get(id)));
      return { ...(meta || {}), songs };
    });
  }

  /** Grava as mudanças do estado: só as músicas alteradas, a ordem e as configurações quando mudam. */
  save(state: any): Promise<SaveResult> {
    return this.enqueue(async () => this.commit(await this.plan(state)));
  }

  /** Primeira gravação sem `load()`: lê os registros do banco para comparar. */
  private async prime(): Promise<void> {
    if (this.primed) return;
    const [records, order, meta] = await Promise.all([this.db.songs.toArray(), this.db.settings.get('order'), this.db.settings.get('meta')]);
    for (const r of records) this.known.set(r.id, knownOf(r));
    for (const id of await this.db.media.toCollection().primaryKeys()) if (!this.idToUrl.has(id)) this.idToUrl.set(id, '');
    this.orderSig = order ? JSON.stringify(order) : null;
    this.metaSig = meta ? JSON.stringify(meta) : null;
    this.primed = true;
  }

  private remember(id: string, url: string): void {
    this.idToUrl.set(id, url);
    if (url) this.urlToId.set(url, id);
  }

  private nextTime(prev: number | undefined): number {
    return Math.max(this.now(), (prev ?? 0) + 1);
  }

  /** Assinatura da música em memória, com a mídia já conhecida trocada pelo id. */
  sigOf(song: any): string {
    return JSON.stringify(replaceDataUrls(song, (u) => this.urlToId.get(u)));
  }

  /** Monta a gravação: mídias novas, registros alterados, exclusões e limpeza de mídia sem uso. */
  async plan(state: any, opts: { prime?: boolean } = {}): Promise<SavePlan> {
    if (opts.prime !== false) await this.prime();
    const songs: any[] = Array.isArray(state?.songs) ? state.songs : [];
    const urls = new Map<string, string>();
    const newMedia: MediaRecord[] = [];
    const all = new Set<string>();
    for (const s of songs) collectDataUrls(s, all);
    for (const u of all) {
      if (this.urlToId.has(u)) continue;
      const m = dataUrlToMedia(u);
      if (!m) continue;
      const id = await hashDataUrl(u);
      urls.set(u, id);
      if (!this.idToUrl.get(id) && !newMedia.some((x) => x.id === id)) newMedia.push({ id, ...m });
    }
    const idFor = (u: string) => this.urlToId.get(u) ?? urls.get(u);

    const known = new Map(this.known);
    const records: SongRecord[] = [];
    const changed: string[] = [];
    const removed: string[] = [];
    const order: string[] = [];
    for (const s of songs) {
      if (!s || typeof s.id !== 'string' || order.includes(s.id)) continue;
      order.push(s.id);
      const stored = replaceDataUrls(s, idFor);
      const sig = JSON.stringify(stored);
      const prev = this.known.get(s.id);
      if (prev && !prev.deleted && prev.sig === sig) continue;
      const rec: SongRecord = { id: s.id, song: stored, updatedAt: this.nextTime(prev?.updatedAt), baseUpdatedAt: prev?.baseUpdatedAt ?? null };
      records.push(rec);
      changed.push(s.id);
      known.set(s.id, knownOf(rec));
    }
    const present = new Set(order);
    for (const [id, k] of this.known) {
      if (k.deleted || present.has(id)) continue;
      const rec: SongRecord = { id, deleted: true, updatedAt: this.nextTime(k.updatedAt), baseUpdatedAt: k.baseUpdatedAt };
      records.push(rec);
      removed.push(id);
      known.set(id, knownOf(rec));
    }

    let gc: string[] = [];
    let media = newMedia;
    if (records.length || newMedia.length) {
      const used = new Set<string>();
      for (const k of known.values()) for (const id of k.refs) used.add(id);
      gc = [...this.idToUrl.keys()].filter((id) => !used.has(id));
      media = newMedia.filter((m) => used.has(m.id));
    }
    const meta = metaOf(state || {});
    const orderSig = JSON.stringify(order);
    const metaSig = JSON.stringify(meta);
    return {
      media, songs: records, gc, changed, removed, known, urls, orderSig, metaSig,
      order: orderSig !== this.orderSig ? order : undefined,
      meta: metaSig !== this.metaSig ? meta : undefined,
    };
  }

  /** Grava o plano numa transação só. Uma falha não grava nada. */
  async commit(plan: SavePlan, extraSettings: Record<string, unknown> = {}): Promise<SaveResult> {
    const extra = Object.entries(extraSettings);
    const work = plan.media.length || plan.songs.length || plan.gc.length || plan.order || plan.meta || extra.length;
    if (work) {
      const db = this.db;
      await db.transaction('rw', db.songs, db.media, db.settings, async () => {
        if (plan.media.length) await db.media.bulkPut(plan.media);
        if (plan.songs.length) await db.songs.bulkPut(plan.songs);
        if (plan.gc.length) await db.media.bulkDelete(plan.gc);
        if (plan.order) await db.settings.put(plan.order, 'order');
        if (plan.meta) await db.settings.put(plan.meta, 'meta');
        for (const [k, v] of extra) await db.settings.put(v, k);
      });
    }
    this.known = plan.known;
    const ids = new Map([...plan.urls].map(([u, id]) => [id, u]));
    for (const m of plan.media) this.remember(m.id, ids.get(m.id) || '');
    for (const id of plan.gc) {
      const u = this.idToUrl.get(id);
      if (u) this.urlToId.delete(u);
      this.idToUrl.delete(id);
    }
    this.orderSig = plan.orderSig;
    this.metaSig = plan.metaSig;
    this.primed = true;
    return { changed: plan.changed, removed: plan.removed };
  }

  /** Data URL de uma mídia gravada. */
  async dataUrlFor(id: string): Promise<string | undefined> {
    const cached = this.idToUrl.get(id);
    if (cached) return cached;
    const m = await this.db.media.get(id);
    return m ? mediaToDataUrl(m.prefix, m.blob) : undefined;
  }

  /** Música gravada → música em memória (data URLs). */
  async restore(stored: any, extra: MediaRecord[] = []): Promise<any> {
    const urls = new Map<string, string>();
    for (const m of extra) urls.set(m.id, await mediaToDataUrl(m.prefix, m.blob));
    for (const id of mediaIdsOf(stored)) if (!urls.has(id)) { const u = await this.dataUrlFor(id); if (u) urls.set(id, u); }
    return restoreDataUrls(stored, (id) => urls.get(id));
  }

  /**
   * Grava a versão da pasta do grupo e atualiza a memória pela função `apply`, na mesma tarefa da fila.
   * Não grava quando a música local mudou depois da leitura (`seenUpdatedAt`) ou tem edição ainda não gravada.
   * Assim a edição local nunca se perde: a próxima leitura da pasta trata o conflito.
   */
  applyRemote(rec: SongRecord, media: MediaRecord[], seenUpdatedAt: number | null, current: () => any | undefined, apply: (song: any | null) => void): Promise<boolean> {
    return this.enqueue(async () => {
      const k = this.known.get(rec.id);
      if ((k?.updatedAt ?? null) !== seenUpdatedAt) return false;
      const mem = current();
      const memSig = mem ? this.sigOf(mem) : DELETED_SIG;
      const savedSig = k ? k.sig : DELETED_SIG;
      if (memSig !== savedSig) return false;
      const full: SongRecord = { ...rec, baseUpdatedAt: rec.updatedAt };
      if (full.deleted) delete full.song;
      await this.db.transaction('rw', this.db.songs, this.db.media, async () => {
        if (media.length) await this.db.media.bulkPut(media);
        await this.db.songs.put(full);
      });
      for (const m of media) this.remember(m.id, await mediaToDataUrl(m.prefix, m.blob));
      this.known.set(rec.id, knownOf(full));
      apply(full.deleted ? null : restoreDataUrls(full.song, (id) => this.idToUrl.get(id)));
      return true;
    });
  }

  /** Marca a versão em comum com a pasta. Quando a música local não mudou desde a leitura, a data passa a ser a da pasta. */
  markSynced(id: string, synced: number, seenUpdatedAt: number): Promise<void> {
    return this.enqueue(async () => {
      const k = this.known.get(id);
      if (!k) return;
      const patch: Partial<SongRecord> = { baseUpdatedAt: synced };
      if (k.updatedAt === seenUpdatedAt) patch.updatedAt = synced;
      await this.db.songs.update(id, patch);
      k.baseUpdatedAt = synced;
      if (patch.updatedAt != null) k.updatedAt = synced;
    });
  }
}
