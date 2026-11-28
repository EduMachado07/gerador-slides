/* storage/appStorage.ts — Instâncias do armazenamento do app (Etapa 2).
   A migração da v51 roda 1 vez, antes de qualquer leitura ou gravação. */
import { libraryDb } from './libraryDb.js';
import { LibraryStore } from './libraryStore.js';
import { migrateFromV51, type MigrationResult } from './migrateV51.js';

export const appDb = libraryDb();
export const appLibrary = new LibraryStore(appDb);

let ready: Promise<MigrationResult> | null = null;

/** Espera a migração da v51. Uma falha não bloqueia o app: a próxima abertura tenta de novo. */
export function storageReady(): Promise<MigrationResult> {
  if (!ready) {
    ready = migrateFromV51(appDb).catch((e) => {
      console.error('Migração da biblioteca da v51 falhou', e);
      return { migrated: false, songs: 0 };
    });
  }
  return ready;
}
