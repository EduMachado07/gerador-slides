// T2.01 e T2.02 — migração da biblioteca da v51 (slideStudioDB / kv / library) para o banco Dexie.
import { describe, expect, it } from 'vitest';
import { migrateFromV51 } from '../../src/storage/migrateV51.js';
import { LibraryStore } from '../../src/storage/libraryStore.js';
import { fixture, fixtureSong } from '../helpers/fixtures.js';
import { failWritesOn, newDb, newFactory, seedV51, storedBytes } from '../helpers/storage.js';

function v51Library() {
  const lib = fixture('biblioteca-v51.json');
  lib.songs.push(fixtureSong('musica-imagem-base64.json'));
  return lib;
}

describe('T2.01 migrar biblioteca-v51.json e musica-imagem-base64.json', () => {
  it('preserva todas as músicas, slides e configurações', async () => {
    const f = newFactory();
    const lib = v51Library();
    await seedV51(f, { library: lib, fundosAuto: false, saveDirHandle: { kind: 'directory', name: 'Slides prontos' } });
    const db = newDb(f);
    const r = await migrateFromV51(db, f);
    expect(r).toEqual({ migrated: true, songs: 21 });

    const loaded = await new LibraryStore(newDb(f)).load();
    expect(loaded).toEqual(lib);
    expect(loaded.vagalumeApiKey).toBe(lib.vagalumeApiKey);
    expect(await db.settings.get('fundosAuto')).toBe(false);
    expect(await db.settings.get('saveDirHandle')).toEqual({ kind: 'directory', name: 'Slides prontos' });
  });

  it('guarda a mídia como Blob, fora do registro da música', async () => {
    const f = newFactory();
    await seedV51(f, { library: v51Library() });
    const db = newDb(f);
    await migrateFromV51(db, f);
    const media = await db.media.toArray();
    expect(media).toHaveLength(2);
    for (const m of media) {
      expect(m.blob).toBeInstanceOf(Blob);
      expect(m.blob.type).toBe('image/png');
    }
    for (const rec of await db.songs.toArray()) expect(JSON.stringify(rec)).not.toContain('data:');
  });

  it('guarda o backup JSON da biblioteca da v51', async () => {
    const f = newFactory();
    const lib = v51Library();
    await seedV51(f, { library: lib });
    const db = newDb(f);
    await migrateFromV51(db, f);
    const backup = await db.settings.get('backupV51');
    expect(backup.blob).toBeInstanceOf(Blob);
    expect(JSON.parse(await backup.blob.text())).toEqual(lib);
    expect(backup.musicas).toBe(21);
  });

  it('não apaga o banco da v51', async () => {
    const f = newFactory();
    await seedV51(f, { library: v51Library() });
    await migrateFromV51(newDb(f), f);
    expect((await f.databases()).map((d) => d.name)).toContain('slideStudioDB');
  });

  it('sem banco da v51, não cria o banco antigo e marca a migração', async () => {
    const f = newFactory();
    const db = newDb(f);
    expect(await migrateFromV51(db, f)).toEqual({ migrated: true, songs: 0 });
    expect((await f.databases()).map((d) => d.name)).not.toContain('slideStudioDB');
    expect(await new LibraryStore(db).load()).toBeNull();
  });

  it('com a fixture de imagem, o banco novo fica menor que o da v51', async () => {
    const f = newFactory();
    const lib = { songs: [fixtureSong('musica-imagem-base64.json')] };
    await seedV51(f, { library: lib });
    const db = newDb(f);
    await migrateFromV51(db, f);
    const v51 = Buffer.byteLength(JSON.stringify(lib));
    const novo = await storedBytes(db);
    const reducao = 1 - novo / v51;
    console.info(`Tamanho: v51 ${v51} B; banco novo ${novo} B; redução ${(reducao * 100).toFixed(1)}%`);
    // A troca de base64 por Blob tira 25% da parte de mídia. O texto da música continua igual.
    expect(reducao).toBeGreaterThanOrEqual(0.2);
  });

  it('a mesma imagem em 3 slides fica gravada 1 vez', async () => {
    const f = newFactory();
    const sg = fixtureSong('musica-imagem-base64.json');
    const img = sg.slides[0].bg;
    sg.slides.push({ ...sg.slides[0], id: 'extra1', bg: { ...img } }, { ...sg.slides[0], id: 'extra2', bg: { ...img } });
    const lib = { songs: [sg] };
    await seedV51(f, { library: lib });
    const db = newDb(f);
    await migrateFromV51(db, f);
    expect(await db.media.count()).toBe(2);
    const reducao = 1 - (await storedBytes(db)) / Buffer.byteLength(JSON.stringify(lib));
    expect(reducao).toBeGreaterThanOrEqual(0.25);
  });
});

describe('T2.02 interromper a migração e reiniciar', () => {
  it('uma falha no meio não grava nada; a nova tentativa grava tudo, sem duplicar', async () => {
    const f = newFactory();
    const lib = v51Library();
    await seedV51(f, { library: lib });

    const broken = newDb(f);
    failWritesOn(broken, 'songs');
    await expect(migrateFromV51(broken, f)).rejects.toThrow('falha simulada');
    broken.close();

    const db = newDb(f);
    expect(await db.songs.count()).toBe(0);
    expect(await db.media.count()).toBe(0);
    expect(await db.settings.get('migracaoV51')).toBeUndefined();

    expect(await migrateFromV51(db, f)).toEqual({ migrated: true, songs: 21 });
    expect(await migrateFromV51(db, f)).toEqual({ migrated: false, songs: 0 });
    expect(await db.songs.count()).toBe(21);
    expect(await new LibraryStore(db).load()).toEqual(lib);
  });

  it('o app gravou músicas antes de a migração dar certo: junta as 2 listas', async () => {
    const f = newFactory();
    const lib = v51Library();
    await seedV51(f, { library: lib });
    const db = newDb(f);
    const nova = { ...structuredClone(lib.songs[0]), id: 'nova_no_app', title: 'Criada no app novo' };
    await new LibraryStore(db).save({ songs: [nova] });
    await migrateFromV51(db, f);
    const loaded = await new LibraryStore(db).load();
    expect(loaded.songs.map((s: any) => s.id)).toEqual(['nova_no_app', ...lib.songs.map((s: any) => s.id)]);
  });

  it('a migração só acontece 1 vez: o app novo não lê de novo a chave da v51', async () => {
    const f = newFactory();
    await seedV51(f, { library: v51Library() });
    const db = newDb(f);
    await migrateFromV51(db, f);
    await seedV51(f, { library: { songs: [] } });
    expect(await migrateFromV51(db, f)).toEqual({ migrated: false, songs: 0 });
    expect(await db.songs.count()).toBe(21);
  });
});
