/**
 * Ajudantes dos testes de armazenamento (Etapa 2).
 * - Cada teste usa um IndexedDB novo e vazio (fake-indexeddb).
 * - `seedV51` grava a biblioteca como a v51 grava: banco `slideStudioDB`, store `kv`, chave `library`.
 * - `FakeDir` imita um `FileSystemDirectoryHandle` em memória (pasta do grupo).
 */
import { IDBFactory, IDBKeyRange } from 'fake-indexeddb';
import { LibraryDb } from '../../src/storage/libraryDb.js';

export function newFactory(): IDBFactory {
  return new IDBFactory();
}

export function newDb(factory: IDBFactory, name = 'teste'): LibraryDb {
  return new LibraryDb(name, { indexedDB: factory, IDBKeyRange });
}

/** Grava pares chave/valor no banco da v51. */
export function seedV51(factory: IDBFactory, entries: Record<string, unknown>): Promise<void> {
  return new Promise((resolve, reject) => {
    const req = factory.open('slideStudioDB', 1);
    req.onupgradeneeded = () => req.result.createObjectStore('kv');
    req.onsuccess = () => {
      const db = req.result;
      const tx = db.transaction('kv', 'readwrite');
      for (const [k, v] of Object.entries(entries)) tx.objectStore('kv').put(v, k);
      tx.oncomplete = () => { db.close(); resolve(); };
      tx.onerror = () => reject(tx.error);
    };
    req.onerror = () => reject(req.error);
  });
}

/** Conta as escritas (put, add, delete) por tabela. Registre antes do primeiro acesso ao banco. */
export function countWrites(db: LibraryDb): Record<string, number> {
  const counts: Record<string, number> = {};
  db.use({
    stack: 'dbcore',
    name: 'contador',
    create(down) {
      return {
        ...down,
        table(name) {
          const t = down.table(name);
          return {
            ...t,
            mutate(req) {
              const n = req.type === 'deleteRange' ? 1 : ('keys' in req && req.keys ? req.keys.length : (req as any).values?.length ?? 1);
              counts[name] = (counts[name] || 0) + n;
              return t.mutate(req);
            },
          };
        },
      };
    },
  });
  return counts;
}

/** Faz a gravação numa tabela falhar (interrupção simulada). */
export function failWritesOn(db: LibraryDb, table: string): void {
  db.use({
    stack: 'dbcore',
    name: 'falha',
    create(down) {
      return {
        ...down,
        table(name) {
          const t = down.table(name);
          return name !== table ? t : { ...t, mutate: () => Promise.reject(new Error('falha simulada')) };
        },
      };
    },
  });
}

/** Tamanho em bytes do que o banco novo guarda: registros em JSON e mídias em Blob. */
export async function storedBytes(db: LibraryDb): Promise<number> {
  let total = 0;
  for (const r of await db.songs.toArray()) total += Buffer.byteLength(JSON.stringify(r));
  for (const m of await db.media.toArray()) total += m.blob.size + Buffer.byteLength(m.prefix);
  return total;
}

class FakeFile {
  constructor(public name: string, public data: Blob, public lastModified: number) {}
  text() { return this.data.text(); }
  arrayBuffer() { return this.data.arrayBuffer(); }
  get size() { return this.data.size; }
  get type() { return this.data.type; }
}

class FakeFileHandle {
  kind = 'file' as const;
  constructor(public name: string, private dir: FakeDir) {}
  async getFile() {
    const f = this.dir.files.get(this.name);
    if (!f) throw new DOMException('Arquivo não existe', 'NotFoundError');
    return new FakeFile(this.name, f, 0) as unknown as File;
  }
  async createWritable() {
    const parts: BlobPart[] = [];
    return {
      write: async (d: BlobPart) => { parts.push(d); },
      close: async () => { this.dir.files.set(this.name, new Blob(parts)); },
    };
  }
}

/** Pasta em memória com a parte da API de arquivos que o app usa. */
export class FakeDir {
  kind = 'directory' as const;
  files = new Map<string, Blob>();
  dirs = new Map<string, FakeDir>();
  permission: PermissionState = 'granted';
  constructor(public name = 'pasta') {}
  async getFileHandle(name: string, opts?: { create?: boolean }) {
    if (!this.files.has(name)) {
      if (!opts?.create) throw new DOMException('Arquivo não existe', 'NotFoundError');
      this.files.set(name, new Blob([]));
    }
    return new FakeFileHandle(name, this);
  }
  async getDirectoryHandle(name: string, opts?: { create?: boolean }) {
    if (!this.dirs.has(name)) {
      if (!opts?.create) throw new DOMException('Pasta não existe', 'NotFoundError');
      this.dirs.set(name, new FakeDir(name));
    }
    return this.dirs.get(name)!;
  }
  async removeEntry(name: string) { this.files.delete(name); }
  async *entries(): AsyncGenerator<[string, any]> {
    for (const n of this.files.keys()) yield [n, new FakeFileHandle(n, this)];
    for (const [n, d] of this.dirs) yield [n, d];
  }
  async queryPermission() { return this.permission; }
  async requestPermission() { return this.permission; }
  /** Lê um arquivo JSON da pasta. */
  async json(name: string): Promise<any> { return JSON.parse(await this.files.get(name)!.text()); }
  async writeJson(name: string, value: unknown) { this.files.set(name, new Blob([JSON.stringify(value)])); }
}
