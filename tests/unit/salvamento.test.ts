// T2.03 — o salvamento grava só a música alterada (1 registro por música, Dexie).
import { describe, expect, it } from 'vitest';
import { LibraryStore } from '../../src/storage/libraryStore.js';
import { fixture, fixtureSong } from '../helpers/fixtures.js';
import { countWrites, newDb, newFactory } from '../helpers/storage.js';

/** Biblioteca de 100 músicas: as 20 da fixture, 5 vezes, com ids novos. */
function library100() {
  const base = fixture('biblioteca-v51.json');
  const songs = [];
  for (let i = 0; i < 5; i++) for (const s of base.songs) songs.push({ ...structuredClone(s), id: `${s.id}_${i}` });
  return { songs, vagalumeApiKey: '' };
}

describe('T2.03 salvar 1 música numa biblioteca de 100', () => {
  it('a primeira gravação grava as 100; a seguinte grava só a música alterada', async () => {
    const f = newFactory();
    const db = newDb(f);
    const writes = countWrites(db);
    const lib = new LibraryStore(db);
    const state = library100();

    const first = await lib.save(state);
    expect(first.changed).toHaveLength(100);
    expect(writes.songs).toBe(100);

    for (const k of Object.keys(writes)) delete writes[k];
    state.songs[42].title = 'Título alterado';
    const r = await lib.save(state);
    expect(r).toEqual({ changed: [state.songs[42].id], removed: [] });
    expect(writes).toEqual({ songs: 1 });
  });

  it('sem mudança, nada é gravado', async () => {
    const db = newDb(newFactory());
    const writes = countWrites(db);
    const lib = new LibraryStore(db);
    const state = library100();
    await lib.save(state);
    for (const k of Object.keys(writes)) delete writes[k];
    expect(await lib.save(state)).toEqual({ changed: [], removed: [] });
    expect(writes).toEqual({});
  });

  it('depois de abrir o app de novo, a gravação continua só da música alterada', async () => {
    const f = newFactory();
    await new LibraryStore(newDb(f)).save(library100());
    const db = newDb(f);
    const writes = countWrites(db);
    const lib = new LibraryStore(db);
    const state = await lib.load();
    state.songs[7].slides[0].lines[0].text = 'Outra linha';
    await lib.save(state);
    expect(writes).toEqual({ songs: 1 });
  });

  it('mudar a ordem grava só a lista de ordem', async () => {
    const db = newDb(newFactory());
    const writes = countWrites(db);
    const lib = new LibraryStore(db);
    const state = library100();
    await lib.save(state);
    for (const k of Object.keys(writes)) delete writes[k];
    state.songs.reverse();
    await lib.save(state);
    expect(writes).toEqual({ settings: 1 });
    expect((await new LibraryStore(db).load()).songs.map((s: any) => s.id)).toEqual(state.songs.map((s) => s.id));
  });

  it('mudar uma configuração da biblioteca grava só as configurações', async () => {
    const db = newDb(newFactory());
    const writes = countWrites(db);
    const lib = new LibraryStore(db);
    const state: any = library100();
    await lib.save(state);
    for (const k of Object.keys(writes)) delete writes[k];
    state.claudeUrl = 'https://claude.ai/new';
    await lib.save(state);
    expect(writes).toEqual({ settings: 1 });
    expect((await new LibraryStore(db).load()).claudeUrl).toBe('https://claude.ai/new');
  });
});

describe('salvamento com mídia', () => {
  it('uma imagem nova grava a música e a mídia; a música volta igual', async () => {
    const f = newFactory();
    const db = newDb(f);
    const writes = countWrites(db);
    const lib = new LibraryStore(db);
    const state = { songs: [fixtureSong('musica-imagem-base64.json')] };
    await lib.save(state);
    expect(writes).toEqual({ media: 2, songs: 1, settings: 2 });
    expect(await new LibraryStore(newDb(f)).load()).toEqual(state);
  });

  it('excluir a música marca a exclusão e apaga a mídia que ficou sem uso', async () => {
    const db = newDb(newFactory());
    const lib = new LibraryStore(db);
    const img = fixtureSong('musica-imagem-base64.json');
    const other = fixture('biblioteca-v51.json').songs[0];
    const state = { songs: [img, other] };
    await lib.save(state);
    expect(await db.media.count()).toBe(2);

    state.songs = [other];
    expect(await lib.save(state)).toEqual({ changed: [], removed: [img.id] });
    expect(await db.media.count()).toBe(0);
    const rec = await db.songs.get(img.id);
    expect(rec?.deleted).toBe(true);
    expect(rec?.song).toBeUndefined();
    expect((await new LibraryStore(db).load()).songs.map((s: any) => s.id)).toEqual([other.id]);
  });

  it('desfazer a exclusão grava a música e a mídia de novo', async () => {
    const f = newFactory();
    const db = newDb(f);
    const lib = new LibraryStore(db);
    const img = fixtureSong('musica-imagem-base64.json');
    const state = { songs: [img] };
    await lib.save(state);
    state.songs = [];
    await lib.save(state);
    state.songs = [img];
    expect(await lib.save(state)).toEqual({ changed: [img.id], removed: [] });
    expect(await new LibraryStore(newDb(f)).load()).toEqual({ songs: [img] });
  });

  it('cada gravação aumenta a data da música', async () => {
    const db = newDb(newFactory());
    const lib = new LibraryStore(db);
    const state = { songs: [fixture('biblioteca-v51.json').songs[0]] };
    await lib.save(state);
    const t1 = (await db.songs.get(state.songs[0].id))!.updatedAt;
    state.songs[0].title += '!';
    await lib.save(state);
    expect((await db.songs.get(state.songs[0].id))!.updatedAt).toBeGreaterThan(t1);
  });

  it('gravações seguidas ficam em fila e não perdem mudança', async () => {
    const db = newDb(newFactory());
    const lib = new LibraryStore(db);
    const state = library100();
    const p1 = lib.save(state);
    state.songs[0].title = 'A';
    const p2 = lib.save(state);
    await Promise.all([p1, p2]);
    expect((await new LibraryStore(db).load()).songs[0].title).toBe('A');
  });
});
