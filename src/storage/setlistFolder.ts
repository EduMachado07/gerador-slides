/* storage/setlistFolder.ts — Repertórios na biblioteca do grupo (Etapa 5, função 9.2, D-064).
   - 1 arquivo `repertorios/<id>.json` por repertório. A raiz da pasta continua só com as músicas (D-042).
   - Mesma regra das músicas (core/sync.ts): só 1 lado mudou → esse lado vence; os 2 mudaram → a versão mais recente vence,
     e a outra vai para `repertorios/<id>.conflito-<data>.json`.
   - Cada PC guarda a data da última versão em comum de cada repertório (settings, chave `repertoriosBase`). */
import { conflictFileName, resolveSync, songIdFromFileName, type SyncSide } from '../core/sync.js';
import { SETLIST_DIR, parseSetlistFile, setlistFileName, setlistSig, setlistTitle, toSetlistFile, type Setlist } from '../core/setlist.js';
import type { LibraryDb } from './libraryDb.js';

export const SETLIST_BASE_KEY = 'repertoriosBase';

export interface SetlistHost {
  setlists(): Setlist[];
  /** Troca a lista de repertórios em memória (e agenda o salvamento). */
  apply(list: Setlist[]): void;
  notify(message: string): void;
}

export interface SetlistReport { recebidos: number; enviados: number; conflitos: number }

const side = (s: Setlist | undefined): SyncSide | null => (s ? { updatedAt: s.updatedAt, sig: setlistSig(s) } : null);

export class SetlistFolder {
  private now: () => number;
  private running: Promise<unknown> = Promise.resolve();

  constructor(private db: LibraryDb, private host: SetlistHost, opts: { now?: () => number } = {}) {
    this.now = opts.now || Date.now;
  }

  /** Lê e grava a subpasta dos repertórios. Uma sincronização por vez. */
  sync(root: FileSystemDirectoryHandle): Promise<SetlistReport> {
    const job = () => this.run(root);
    const r = this.running.then(job, job);
    this.running = r.catch(() => {});
    return r;
  }

  private async run(root: FileSystemDirectoryHandle): Promise<SetlistReport> {
    const report: SetlistReport = { recebidos: 0, enviados: 0, conflitos: 0 };
    let dir: FileSystemDirectoryHandle;
    try { dir = await root.getDirectoryHandle(SETLIST_DIR); } catch (e) {
      if ((e as any)?.name !== 'NotFoundError') throw e;
      // Sem repertórios neste PC: a pasta do grupo não ganha uma subpasta vazia.
      if (!this.host.setlists().length) return report;
      dir = await root.getDirectoryHandle(SETLIST_DIR, { create: true });
    }
    const remote = new Map<string, Setlist>();
    for await (const [name, h] of (dir as any).entries()) {
      if (h.kind !== 'file' || !songIdFromFileName(name)) continue;
      try {
        const s = parseSetlistFile(JSON.parse(await (await h.getFile()).text()));
        if (s) remote.set(s.id, s);
      } catch { /* arquivo inválido ou ainda em sincronização no Drive: fica para a próxima leitura */ }
    }
    const bases: Record<string, number> = { ...((await this.db.settings.get(SETLIST_BASE_KEY)) || {}) };
    const local = this.host.setlists();
    const byId = new Map(local.map((s) => [s.id, s]));
    const ids = [...new Set([...byId.keys(), ...remote.keys()])];
    let changed = false;
    const next = new Map(byId);

    for (const id of ids) {
      const l = byId.get(id), r = remote.get(id);
      if (!l && r?.excluido) continue;
      const d = resolveSync(side(l), side(r), bases[id] ?? null);
      if (d.winner === 'same') { bases[id] = r ? r.updatedAt : l!.updatedAt; continue; }
      if (d.winner === 'local' && l) {
        if (d.conflict && r && !r.excluido) await this.saveConflict(dir, r, report);
        await this.write(dir, l);
        bases[id] = l.updatedAt;
        report.enviados++;
      } else if (d.winner === 'remote' && r) {
        if (d.conflict && l && !l.excluido) await this.saveConflict(dir, l, report);
        next.set(id, r);
        bases[id] = r.updatedAt;
        changed = true;
        report.recebidos++;
      }
    }
    await this.db.settings.put(bases, SETLIST_BASE_KEY);
    if (changed) {
      // A lista em memória pode ter mudado durante a leitura: só os repertórios recebidos são trocados.
      const current = this.host.setlists();
      const seen = new Set(current.map((s) => s.id));
      const merged = current.map((s) => (remote.get(s.id) && next.get(s.id) === remote.get(s.id) ? remote.get(s.id)! : s));
      for (const [id, s] of next) if (!seen.has(id)) merged.push(s);
      this.host.apply(merged);
    }
    return report;
  }

  private async write(dir: FileSystemDirectoryHandle, s: Setlist, name = setlistFileName(s.id)): Promise<void> {
    const w = await (await dir.getFileHandle(name, { create: true })).createWritable();
    await w.write(JSON.stringify(toSetlistFile(s)));
    await w.close();
  }

  private async saveConflict(dir: FileSystemDirectoryHandle, loser: Setlist, report: SetlistReport): Promise<void> {
    const name = conflictFileName(loser.id, this.now());
    await this.write(dir, loser, name);
    report.conflitos++;
    this.host.notify(`Repertório “${setlistTitle(loser)}” mudou em 2 PCs. Ficou a versão mais recente; a outra está no arquivo ${SETLIST_DIR}/${name} da pasta do grupo.`);
  }
}
