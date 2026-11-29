// T2.05 e a lógica de T2.04 — biblioteca do grupo numa pasta: 1 `<id>.json` por música, conflitos.
import { beforeEach, describe, expect, it } from 'vitest';
import { conflictFileName, resolveSync, songFileName, songIdFromFileName } from '../../src/core/sync.js';
import { LibraryStore } from '../../src/storage/libraryStore.js';
import { GroupFolder, type FolderHost } from '../../src/storage/groupFolder.js';
import { fixture, fixtureSong } from '../helpers/fixtures.js';
import { FakeDir, newDb, newFactory } from '../helpers/storage.js';

describe('regra de sincronização (core/sync)', () => {
  const side = (updatedAt: number, sig = 's' + updatedAt) => ({ updatedAt, sig });

  it('mesmo conteúdo: nada a fazer', () => {
    expect(resolveSync(side(5, 'x'), side(9, 'x'), null)).toEqual({ winner: 'same', conflict: false });
  });
  it('só um lado existe: esse lado vence', () => {
    expect(resolveSync(side(5), null, null)).toEqual({ winner: 'local', conflict: false });
    expect(resolveSync(null, side(5), null)).toEqual({ winner: 'remote', conflict: false });
  });
  it('só um lado mudou desde a última sincronização: sem conflito', () => {
    expect(resolveSync(side(10), side(20), 10)).toEqual({ winner: 'remote', conflict: false });
    expect(resolveSync(side(20), side(10), 10)).toEqual({ winner: 'local', conflict: false });
  });
  it('os 2 lados mudaram: a versão mais recente vence, com conflito', () => {
    expect(resolveSync(side(30), side(20), 10)).toEqual({ winner: 'local', conflict: true });
    expect(resolveSync(side(20), side(30), 10)).toEqual({ winner: 'remote', conflict: true });
    expect(resolveSync(side(20), side(30), null)).toEqual({ winner: 'remote', conflict: true });
  });
  it('empate de data: os 2 PCs escolhem a mesma versão', () => {
    const a = resolveSync(side(20, 'a'), side(20, 'b'), 10);
    const b = resolveSync(side(20, 'b'), side(20, 'a'), 10);
    expect(a.conflict && b.conflict).toBe(true);
    expect(a.winner).not.toBe(b.winner);
  });
  it('nomes de arquivo válidos no Windows', () => {
    expect(songFileName('id_abc_123')).toBe('id_abc_123.json');
    expect(songFileName('a:b/c')).toBe('a_b_c.json');
    expect(songIdFromFileName('id_abc_123.json')).toBe('id_abc_123');
    expect(songIdFromFileName('id_abc.conflito-2026-11-28-101500.json')).toBeNull();
    expect(songIdFromFileName('notas.txt')).toBeNull();
    const name = conflictFileName('id_abc', new Date(2026, 10, 28, 10, 15, 0).getTime());
    expect(name).toBe('id_abc.conflito-2026-11-28-101500.json');
    expect(name).not.toMatch(/[<>:"/\\|?*]/);
  });
});

/** Um PC com o app: banco próprio, estado em memória e a pasta do grupo. */
function makePc(dir: FakeDir, clock: { t: number }, songs: any[] = []) {
  const db = newDb(newFactory());
  const lib = new LibraryStore(db, { now: () => clock.t });
  const state: any = { songs };
  const notes: string[] = [];
  const pc = {
    db, lib, state, notes, editing: null as string | null,
    folder: null as unknown as GroupFolder,
    save: async () => { const r = await lib.save(state); await pc.folder.push([...r.changed, ...r.removed]); return r; },
  };
  const host: FolderHost = {
    songs: () => state.songs,
    editingId: () => pc.editing,
    apply: ({ put, removed }) => {
      for (const s of put) {
        const i = state.songs.findIndex((x: any) => x.id === s.id);
        if (i >= 0) state.songs[i] = s; else state.songs.push(s);
      }
      state.songs = state.songs.filter((x: any) => !removed.includes(x.id));
    },
    notify: (m) => notes.push(m),
  };
  pc.folder = new GroupFolder(db, lib, host, { now: () => clock.t });
  void dir;
  return pc;
}

describe('pasta do grupo (storage/groupFolder)', () => {
  let dir: FakeDir;
  let clock: { t: number };
  const songA = () => structuredClone(fixture('biblioteca-v51.json').songs[0]);
  const songImg = () => fixtureSong('musica-imagem-base64.json');

  beforeEach(() => {
    dir = new FakeDir('Biblioteca do grupo');
    clock = { t: 1_000 };
  });

  it('T2.04 grava 1 arquivo .json válido por música, com a mídia em midia/', async () => {
    const a = makePc(dir, clock, [songA(), songImg()]);
    await a.lib.save(a.state);
    await a.folder.connect(dir as any);
    const names = [...dir.files.keys()].sort();
    expect(names).toEqual(a.state.songs.map((s: any) => songFileName(s.id)).sort());
    for (const s of a.state.songs) {
      const file = await dir.json(songFileName(s.id));
      expect(file).toMatchObject({ formato: 'slides-holyrics-pasta-grupo', versao: 1, id: s.id });
      expect(file.updatedAt).toBeGreaterThan(0);
      expect(JSON.stringify(file)).not.toContain(';base64,');
    }
    expect(dir.dirs.get('midia')!.files.size).toBe(2);
  });

  it('T2.04 uma música salva no PC A aparece no PC B, igual', async () => {
    const a = makePc(dir, clock, [songA(), songImg()]);
    await a.lib.save(a.state);
    await a.folder.connect(dir as any);

    const b = makePc(dir, clock);
    const r = await b.folder.connect(dir as any);
    expect(r.recebidas).toBe(2);
    expect(b.state.songs).toEqual(a.state.songs);
    await b.lib.save(b.state); // no app, a mudança na lista chama scheduleSave (grava a ordem)
    expect(await new LibraryStore(b.db).load()).toEqual(a.state);
  });

  it('T2.04 uma edição e uma exclusão no PC A chegam ao PC B na próxima leitura (foco na janela)', async () => {
    const a = makePc(dir, clock, [songA(), songImg()]);
    await a.lib.save(a.state);
    await a.folder.connect(dir as any);
    const b = makePc(dir, clock);
    await b.folder.connect(dir as any);

    clock.t = 2_000;
    a.state.songs[0].title = 'Editada no PC A';
    a.state.songs.splice(1, 1);
    await a.save();
    expect((await dir.json(songFileName(songImg().id))).excluida).toBe(true);

    await b.folder.sync();
    expect(b.state.songs.map((s: any) => s.title)).toEqual(['Editada no PC A']);
  });

  it('T2.05 os 2 PCs editam a mesma música: a mais recente vence e a outra fica no arquivo de conflito', async () => {
    const a = makePc(dir, clock, [songA()]);
    await a.lib.save(a.state);
    await a.folder.connect(dir as any);
    const b = makePc(dir, clock);
    await b.folder.connect(dir as any);
    const id = a.state.songs[0].id;

    clock.t = 2_000;
    b.state.songs[0].title = 'Versão do PC B';
    await b.save();
    clock.t = 3_000;
    a.state.songs[0].title = 'Versão do PC A';
    const r = await a.save();
    expect(r.changed).toEqual([id]);

    expect((await dir.json(songFileName(id))).musica.title).toBe('Versão do PC A');
    const conflicts = [...dir.files.keys()].filter((n) => n.includes('.conflito-'));
    expect(conflicts).toEqual([conflictFileName(id, 3_000)]);
    const lost = await dir.json(conflicts[0]);
    expect(lost.formato).toBe('slides-holyrics-musica');
    expect(lost.musica.title).toBe('Versão do PC B');
    expect(a.notes.join(' ')).toContain('conflito');

    await b.folder.sync();
    expect(b.state.songs[0].title).toBe('Versão do PC A');
  });

  it('T2.05 a versão do outro PC é mais recente: ela vence e a versão local vai para o arquivo de conflito', async () => {
    const a = makePc(dir, clock, [songImg()]);
    await a.lib.save(a.state);
    await a.folder.connect(dir as any);
    const b = makePc(dir, clock);
    await b.folder.connect(dir as any);

    clock.t = 2_000;
    a.state.songs[0].title = 'Local antiga';
    await a.lib.save(a.state); // sem pasta neste momento (permissão ou rede)
    clock.t = 3_000;
    b.state.songs[0].title = 'Remota nova';
    await b.save();

    await a.folder.sync();
    expect(a.state.songs[0].title).toBe('Remota nova');
    const conflicts = [...dir.files.keys()].filter((n) => n.includes('.conflito-'));
    expect(conflicts).toHaveLength(1);
    const lost = await dir.json(conflicts[0]);
    expect(lost.musica.title).toBe('Local antiga');
    // O arquivo de conflito é uma música da v51: importa pelo botão Importar, com a imagem.
    expect(lost.musica.slides[0].bg.value).toBe(songImg().slides[0].bg.value);
  });

  it('uma exclusão contra uma edição mais recente: a edição vence e nada se perde', async () => {
    const a = makePc(dir, clock, [songA()]);
    await a.lib.save(a.state);
    await a.folder.connect(dir as any);
    const b = makePc(dir, clock);
    await b.folder.connect(dir as any);

    clock.t = 2_000;
    a.state.songs = [];
    await a.lib.save(a.state);
    clock.t = 3_000;
    b.state.songs[0].title = 'Editada';
    await b.save();
    await a.folder.sync();
    expect(a.state.songs.map((s: any) => s.title)).toEqual(['Editada']);
  });

  it('a música aberta no editor não muda durante a edição', async () => {
    const a = makePc(dir, clock, [songA()]);
    await a.lib.save(a.state);
    await a.folder.connect(dir as any);
    const b = makePc(dir, clock);
    await b.folder.connect(dir as any);
    const id = a.state.songs[0].id;

    clock.t = 2_000;
    a.state.songs[0].title = 'Nova';
    await a.save();
    b.editing = id;
    await b.folder.sync();
    expect(b.state.songs[0].title).not.toBe('Nova');
    b.editing = null;
    await b.folder.sync();
    expect(b.state.songs[0].title).toBe('Nova');
  });

  it('sem permissão na pasta, o app avisa e não lê nem grava', async () => {
    const a = makePc(dir, clock, [songA()]);
    await a.lib.save(a.state);
    dir.permission = 'prompt';
    await a.folder.connect(dir as any);
    expect(a.folder.status).toBe('sem-permissao');
    expect(dir.files.size).toBe(0);
  });

  it('um arquivo inválido na pasta não interrompe a leitura', async () => {
    const a = makePc(dir, clock, [songA()]);
    await a.lib.save(a.state);
    dir.files.set('quebrado.json', new Blob(['{ isto não é JSON']));
    dir.files.set('outro.json', new Blob(['{"formato":"outro"}']));
    await a.folder.connect(dir as any);
    expect(a.folder.status).toBe('conectada');
    expect(a.state.songs).toHaveLength(1);
  });

  it('a pasta fica lembrada: depois de reabrir o app, a conexão volta', async () => {
    const a = makePc(dir, clock, [songA()]);
    await a.lib.save(a.state);
    await a.folder.connect(dir as any);
    expect(await a.db.settings.get('pastaGrupoHandle')).toBeTruthy();
    // No navegador, o IndexedDB guarda o handle da pasta. Aqui, a pasta falsa perde os métodos na cópia; o teste devolve a original.
    const host: FolderHost = { songs: () => a.state.songs, editingId: () => null, apply: () => {}, notify: () => {} };
    const again = new GroupFolder(a.db, a.lib, host, { reviveHandle: () => dir as any });
    await again.restore();
    expect(again.status).toBe('conectada');
    dir.permission = 'prompt';
    await again.restore();
    expect(again.status).toBe('sem-permissao');
    await again.forget();
    expect(again.status).toBe('desligada');
    expect(await a.db.settings.get('pastaGrupoHandle')).toBeUndefined();
  });
});
