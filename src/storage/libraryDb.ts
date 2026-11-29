/* storage/libraryDb.ts — Banco da biblioteca a partir da Etapa 2 (D-010).
   - songs: 1 registro por música. A mídia fica como referência { $media: id }.
   - media: imagens e vídeos enviados, como Blob.
   - settings: configurações (ordem das músicas, chaves da v51, pastas escolhidas, backup).
   O banco da v51 (slideStudioDB) continua no navegador, sem mudança. */
import Dexie, { type DexieOptions, type Table } from 'dexie';

export const LIBRARY_DB_NAME = 'slidesAnimadosDB';

export interface SongRecord {
  id: string;
  /** Música gravada (sem data URL). Uma exclusão não tem música. */
  song?: any;
  /** Data desta versão (ms). */
  updatedAt: number;
  /** Data da última versão em comum com a pasta do grupo. */
  baseUpdatedAt?: number | null;
  /** Marca de exclusão: impede que a música volte pela pasta do grupo. */
  deleted?: boolean;
}

export interface MediaRecord {
  /** SHA-256 da data URL. */
  id: string;
  /** Início da data URL. Exemplo: `data:image/png;base64`. */
  prefix: string;
  blob: Blob;
}

export class LibraryDb extends Dexie {
  songs!: Table<SongRecord, string>;
  media!: Table<MediaRecord, string>;
  settings!: Table<any, string>;

  constructor(name: string = LIBRARY_DB_NAME, options?: DexieOptions) {
    super(name, options);
    this.version(1).stores({ songs: 'id', media: 'id', settings: '' });
  }
}

let current: LibraryDb | null = null;

/** Banco do app (1 conexão por página). */
export function libraryDb(): LibraryDb {
  if (!current) current = new LibraryDb();
  return current;
}
