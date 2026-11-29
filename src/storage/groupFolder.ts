/* storage/groupFolder.ts — Biblioteca do grupo numa pasta (Etapa 2, tarefas 6 a 10; D-011 e D-040).
   - 1 arquivo `<id>.json` por música. As mídias ficam em `midia/<id>.<ext>`, gravadas 1 vez.
   - O app lê a pasta na abertura e quando a janela recebe o foco.
   - Conflito: a versão mais recente vence. A outra vai para `<id>.conflito-<data>.json`, no formato de música da v51
     (o botão "Importar" abre esse arquivo).
   - Uma exclusão grava `excluida: true`. Assim a música não volta pelo outro PC. */
import { mediaExtension, mediaIdsOf } from '../core/mediaRefs.js';
import { conflictFileName, DELETED_SIG, resolveSync, songFileName, songIdFromFileName, type SyncSide } from '../core/sync.js';
import type { LibraryDb, MediaRecord, SongRecord } from './libraryDb.js';
import type { LibraryStore } from './libraryStore.js';

export const FOLDER_FILE_FORMAT = 'slides-holyrics-pasta-grupo';
export const FOLDER_HANDLE_KEY = 'pastaGrupoHandle';
/* Mesmo formato do arquivo "📤 Enviar" da v51 (ui/share.js). */
const SONG_FILE_FORMAT = 'slides-holyrics-musica';
const MEDIA_DIR = 'midia';

export type FolderStatus = 'desligada' | 'conectada' | 'sem-permissao';

/** O que a pasta precisa do app: a lista em memória e a atualização da tela. */
export interface FolderHost {
  songs(): any[];
  /** Id da música aberta no editor. Ela não muda durante a edição. */
  editingId(): string | null;
  apply(changes: { put: any[]; removed: string[] }): void;
  notify(message: string): void;
}

export interface FolderOptions {
  now?: () => number;
  /** Devolve o handle da pasta lido do banco. No navegador, é o próprio valor. */
  reviveHandle?: (saved: any) => FileSystemDirectoryHandle;
}

export interface SyncReport {
  recebidas: number;
  enviadas: number;
  conflitos: number;
}

interface FolderFile {
  formato: string;
  versao: number;
  id: string;
  updatedAt: number;
  excluida?: boolean;
  musica?: any;
  midia?: Record<string, { arquivo: string; prefixo: string }>;
}

const empty = (): SyncReport => ({ recebidas: 0, enviadas: 0, conflitos: 0 });

function isNotFound(e: unknown): boolean {
  return !!e && (e as any).name === 'NotFoundError';
}

function sideOfRecord(rec: SongRecord | undefined): SyncSide | null {
  return rec ? { updatedAt: rec.updatedAt, sig: rec.deleted ? DELETED_SIG : JSON.stringify(rec.song) } : null;
}

function sideOfFile(f: FolderFile | null): SyncSide | null {
  return f ? { updatedAt: f.updatedAt, sig: f.excluida ? DELETED_SIG : JSON.stringify(f.musica) } : null;
}

function parseFolderFile(text: string): FolderFile | null {
  try {
    const f = JSON.parse(text);
    if (!f || f.formato !== FOLDER_FILE_FORMAT || typeof f.id !== 'string' || typeof f.updatedAt !== 'number') return null;
    if (!f.excluida && !(f.musica && Array.isArray(f.musica.slides))) return null;
    return f;
  } catch {
    return null;
  }
}

export class GroupFolder {
  status: FolderStatus = 'desligada';
  handle: FileSystemDirectoryHandle | null = null;
  private running: Promise<unknown> = Promise.resolve();
  private now: () => number;
  private revive: (saved: any) => FileSystemDirectoryHandle;

  constructor(private db: LibraryDb, private lib: LibraryStore, private host: FolderHost, opts: FolderOptions = {}) {
    this.now = opts.now || Date.now;
    this.revive = opts.reviveHandle || ((h) => h);
  }

  get name(): string {
    return this.handle?.name || '';
  }

  /** Uma leitura ou gravação da pasta por vez. */
  private exclusive<T>(job: () => Promise<T>): Promise<T> {
    const run = this.running.then(job, job);
    this.running = run.catch(() => {});
    return run;
  }

  private async checkPermission(ask: boolean): Promise<void> {
    const h = this.handle as any;
    if (!h) { this.status = 'desligada'; return; }
    let p: PermissionState = 'prompt';
    try { p = await h.queryPermission({ mode: 'readwrite' }); } catch {}
    if (p !== 'granted' && ask) { try { p = await h.requestPermission({ mode: 'readwrite' }); } catch {} }
    this.status = p === 'granted' ? 'conectada' : 'sem-permissao';
  }

  /** Abertura do app: volta a pasta escolhida antes, sem pedir permissão (o pedido exige um clique). */
  async restore(): Promise<FolderStatus> {
    const saved = await this.db.settings.get(FOLDER_HANDLE_KEY);
    this.handle = saved ? this.revive(saved) : null;
    await this.checkPermission(false);
    return this.status;
  }

  /** Liga a pasta escolhida pelo usuário e faz a primeira leitura. */
  async connect(handle: FileSystemDirectoryHandle): Promise<SyncReport> {
    this.handle = handle;
    await this.db.settings.put(handle, FOLDER_HANDLE_KEY);
    await this.checkPermission(true);
    return this.sync();
  }

  /** Botão "Reconectar pasta": pede a permissão de novo (precisa de um clique). */
  async reconnect(): Promise<SyncReport> {
    await this.checkPermission(true);
    return this.sync();
  }

  /** Desliga a pasta. Os arquivos da pasta e as músicas do aparelho ficam como estão. */
  async forget(): Promise<void> {
    await this.db.settings.delete(FOLDER_HANDLE_KEY);
    this.handle = null;
    this.status = 'desligada';
  }

  /** Lê a pasta inteira: recebe as mudanças dos outros PCs e envia as músicas locais. */
  sync(): Promise<SyncReport> {
    return this.exclusive(async () => {
      const report = empty();
      if (this.status !== 'conectada' || !this.handle) return report;
      await this.checkPermission(false);
      if (this.status !== 'conectada') return report;
      const files: [string, FileSystemFileHandle][] = [];
      for await (const [name, h] of (this.handle as any).entries()) {
        if (h.kind === 'file' && songIdFromFileName(name)) files.push([name, h]);
      }
      const seen = new Set<string>();
      for (const [name, h] of files) {
        seen.add(songIdFromFileName(name)!);
        const remote = await this.readFile(h);
        if (!remote) continue; // arquivo inválido ou ainda em sincronização no Drive: fica para a próxima leitura
        seen.add(remote.id);
        await this.syncOne(remote.id, remote, report);
      }
      const order = new Map(this.host.songs().map((s, i) => [s.id, i]));
      const locals = (await this.db.songs.toArray())
        .filter((r) => !seen.has(r.id) && !seen.has(songIdFromFileName(songFileName(r.id))!))
        .sort((a, b) => (order.get(a.id) ?? 1e9) - (order.get(b.id) ?? 1e9));
      for (const rec of locals) await this.syncOne(rec.id, null, report);
      return report;
    });
  }

  /** Depois de uma gravação local: envia as músicas alteradas ou excluídas. */
  push(ids: string[]): Promise<SyncReport> {
    return this.exclusive(async () => {
      const report = empty();
      if (this.status !== 'conectada' || !this.handle || !ids.length) return report;
      for (const id of ids) {
        let remote: FolderFile | null = null;
        try {
          remote = await this.readFile(await this.handle.getFileHandle(songFileName(id)));
        } catch (e) {
          if (!isNotFound(e)) throw e;
        }
        await this.syncOne(id, remote, report);
      }
      return report;
    });
  }

  private async readFile(h: FileSystemFileHandle): Promise<FolderFile | null> {
    try { return parseFolderFile(await (await h.getFile()).text()); } catch { return null; }
  }

  private async writeText(dir: FileSystemDirectoryHandle, name: string, data: string | Blob): Promise<void> {
    const w = await (await dir.getFileHandle(name, { create: true })).createWritable();
    await w.write(data);
    await w.close();
  }

  private async syncOne(id: string, remote: FolderFile | null, report: SyncReport): Promise<void> {
    const rec = await this.db.songs.get(id);
    if (!rec && remote?.excluida) return;
    if (rec?.deleted && !remote) return;
    const base = rec?.baseUpdatedAt ?? null;
    const d = resolveSync(sideOfRecord(rec), sideOfFile(remote), base);

    if (d.winner === 'same') {
      if (rec && remote && (rec.baseUpdatedAt !== remote.updatedAt || rec.updatedAt !== remote.updatedAt)) {
        await this.lib.markSynced(id, remote.updatedAt, rec.updatedAt);
      }
      return;
    }

    if (d.winner === 'local' && rec) {
      if (d.conflict && remote && !remote.excluida) await this.saveConflict(id, remote.musica, await this.readMedia(remote), report);
      await this.writeRecord(rec);
      await this.lib.markSynced(id, rec.updatedAt, rec.updatedAt);
      report.enviadas++;
      return;
    }

    if (d.winner === 'remote' && remote) {
      if (this.host.editingId() === id) return; // fica para a próxima leitura, depois da edição
      const media = remote.excluida ? [] : await this.readMedia(remote);
      if (!media) return; // mídia ainda não chegou pelo Drive
      if (d.conflict && rec && !rec.deleted) await this.saveConflict(id, rec.song, [], report);
      const incoming: SongRecord = remote.excluida
        ? { id, deleted: true, updatedAt: remote.updatedAt }
        : { id, song: remote.musica, updatedAt: remote.updatedAt };
      const current = () => this.host.songs().find((s) => s && s.id === id);
      const applied = await this.lib.applyRemote(incoming, media, rec ? rec.updatedAt : null, current, (song) => {
        this.host.apply(song ? { put: [song], removed: [] } : { put: [], removed: [id] });
      });
      if (applied) report.recebidas++;
    }
  }

  /** Grava a música (ou a exclusão) e as mídias que ainda não estão na pasta. */
  private async writeRecord(rec: SongRecord): Promise<void> {
    const dir = this.handle!;
    const file: FolderFile = { formato: FOLDER_FILE_FORMAT, versao: 1, id: rec.id, updatedAt: rec.updatedAt };
    if (rec.deleted) file.excluida = true;
    else {
      file.musica = rec.song;
      file.midia = {};
      const ids = [...mediaIdsOf(rec.song)];
      if (ids.length) {
        const mdir = await dir.getDirectoryHandle(MEDIA_DIR, { create: true });
        for (const m of await this.db.media.bulkGet(ids)) {
          if (!m) continue;
          const name = m.id + '.' + mediaExtension(m.blob.type);
          file.midia[m.id] = { arquivo: MEDIA_DIR + '/' + name, prefixo: m.prefix };
          try { await mdir.getFileHandle(name); } catch (e) {
            if (!isNotFound(e)) throw e;
            await this.writeText(mdir, name, m.blob);
          }
        }
      }
    }
    await this.writeText(dir, songFileName(rec.id), JSON.stringify(file));
  }

  /** Lê as mídias da música que o banco local ainda não tem. Devolve null quando falta um arquivo. */
  private async readMedia(remote: FolderFile): Promise<MediaRecord[] | null> {
    const out: MediaRecord[] = [];
    const ids = [...mediaIdsOf(remote.musica)];
    const have = await this.db.media.bulkGet(ids);
    for (let i = 0; i < ids.length; i++) {
      if (have[i]) continue;
      const ref = remote.midia?.[ids[i]];
      if (!ref) return null;
      try {
        const [dirName, name] = ref.arquivo.split('/');
        const mdir = await this.handle!.getDirectoryHandle(dirName);
        const f = await (await mdir.getFileHandle(name)).getFile();
        const type = ref.prefixo.slice(5).split(';')[0] || 'application/octet-stream';
        out.push({ id: ids[i], prefix: ref.prefixo, blob: new Blob([await f.arrayBuffer()], { type }) });
      } catch {
        return null;
      }
    }
    return out;
  }

  /** Grava a versão que perdeu como arquivo de música da v51, com a mídia dentro. */
  private async saveConflict(id: string, stored: any, media: MediaRecord[] | null, report: SyncReport): Promise<void> {
    const musica = await this.lib.restore(stored, media || []);
    const name = conflictFileName(id, this.now());
    const file = { formato: SONG_FILE_FORMAT, versao: 1, app: 'v52', exportadoEm: new Date(this.now()).toISOString(), musica };
    await this.writeText(this.handle!, name, JSON.stringify(file, null, 2));
    report.conflitos++;
    this.host.notify(`Música “${musica?.title || 'sem título'}” mudou em 2 PCs. Ficou a versão mais recente; a outra está no arquivo ${name} (conflito) da pasta do grupo. Para ver, use ⭱ Importar.`);
  }
}
