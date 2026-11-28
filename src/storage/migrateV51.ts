/* storage/migrateV51.ts — Migração da biblioteca da v51 para o banco novo (Etapa 2, tarefas 2 a 4).
   AVISO: a migração mexe nos dados dos voluntários. Por isso:
   - o backup JSON da chave `library` entra no banco novo, na mesma transação;
   - tudo é gravado numa transação só: uma falha não grava nada, e a próxima abertura tenta de novo;
   - o banco da v51 (slideStudioDB) fica no navegador, sem mudança. */
import { LibraryStore } from './libraryStore.js';
import type { LibraryDb } from './libraryDb.js';

/* Nomes fixos da v51 (regra 7): banco, store e chave da biblioteca. */
export const V51_DB_NAME = 'slideStudioDB';
export const V51_STORE = 'kv';
export const V51_LIBRARY_KEY = 'library';
export const MIGRATION_KEY = 'migracaoV51';
export const BACKUP_KEY = 'backupV51';

/** Lê todas as chaves do banco da v51. Devolve null quando o banco não existe (e não cria o banco). */
export function readV51Kv(factory: IDBFactory = indexedDB): Promise<Map<string, unknown> | null> {
  return new Promise((resolve, reject) => {
    let created = false;
    const req = factory.open(V51_DB_NAME);
    req.onupgradeneeded = () => { created = true; req.transaction?.abort(); };
    req.onsuccess = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(V51_STORE)) { db.close(); resolve(null); return; }
      const out = new Map<string, unknown>();
      const tx = db.transaction(V51_STORE, 'readonly');
      const cur = tx.objectStore(V51_STORE).openCursor();
      cur.onsuccess = () => {
        const c = cur.result;
        if (c) { out.set(String(c.key), c.value); c.continue(); }
      };
      tx.oncomplete = () => { db.close(); resolve(out); };
      tx.onerror = () => { db.close(); reject(tx.error); };
    };
    req.onerror = () => {
      // O banco não existia: a abertura foi cancelada de propósito, sem criar o banco.
      if (created) { resolve(null); return; }
      reject(req.error);
    };
  });
}

export interface MigrationResult {
  /** A migração aconteceu agora. */
  migrated: boolean;
  /** Músicas migradas. */
  songs: number;
}

/**
 * Copia a biblioteca e as outras chaves da v51 para o banco novo, 1 vez só.
 * A marca `migracaoV51` entra na mesma transação: uma migração interrompida recomeça do início, sem duplicar.
 */
export async function migrateFromV51(db: LibraryDb, factory?: IDBFactory, now: () => number = Date.now): Promise<MigrationResult> {
  if (await db.settings.get(MIGRATION_KEY)) return { migrated: false, songs: 0 };
  const kv = await readV51Kv(factory);
  const library: any = kv?.get(V51_LIBRARY_KEY);
  const valid = !!library && Array.isArray(library.songs);
  const extra: Record<string, unknown> = {};
  for (const [k, v] of kv || []) if (k !== V51_LIBRARY_KEY) extra[k] = v;
  const songs = valid ? library.songs.length : 0;
  if (valid) {
    extra[BACKUP_KEY] = {
      blob: new Blob([JSON.stringify(library, null, 2)], { type: 'application/json' }),
      em: now(),
      musicas: songs,
    };
  }
  extra[MIGRATION_KEY] = { em: now(), musicas: songs, origem: kv ? V51_DB_NAME : null };

  const store = new LibraryStore(db, { now });
  let state: any = valid ? library : { songs: [] };
  // O app já gravou músicas sem a migração (uma tentativa anterior falhou): junta as 2 listas, sem apagar nada.
  const current = valid && (await db.songs.count()) ? await store.load() : null;
  if (current) {
    const have = new Set(current.songs.map((s: any) => s.id));
    state = { ...library, ...current, songs: [...current.songs, ...library.songs.filter((s: any) => !have.has(s.id))] };
  }
  const plan = await store.plan(state);
  if (!valid) { plan.order = undefined; plan.meta = undefined; }
  await store.commit(plan, extra);
  return { migrated: true, songs };
}
