// Etapa 5, função 9.2: repertório do culto (D-064).
// Regras puras (core/setlist) e o repertório na biblioteca do grupo (storage/setlistFolder).
import { beforeEach, describe, expect, it } from 'vitest';
import {
  SETLIST_DIR, SETLIST_FILE_FORMAT, addSongToSetlist, deleteSetlist, formatSetlistDate, isValidSetlistDate, moveSong,
  newSetlist, parseSetlistFile, readSetlists, removeSongAt, renameSetlist, resolveSetlistSongs, setSetlistDate,
  setlistTitle, toSetlistFile, visibleSetlists, type Setlist,
} from '../../src/core/setlist';
import { SetlistFolder, type SetlistHost } from '../../src/storage/setlistFolder';
import { FakeDir, newDb, newFactory } from '../helpers/storage';

const base = (): Setlist => newSetlist('r1', '2026-11-29', 100);

describe('repertório: criar e editar', () => {
  it('cria com data, sem músicas e sem nome', () => {
    expect(base()).toEqual({ id: 'r1', data: '2026-11-29', nome: '', musicas: [], updatedAt: 100 });
  });

  it('a data precisa ser real, no formato AAAA-MM-DD', () => {
    expect(isValidSetlistDate('2026-11-29')).toBe(true);
    expect(isValidSetlistDate('2028-02-29')).toBe(true);
    for (const d of ['2026-02-30', '2026-13-01', '29/11/2026', '', '2026-1-1']) expect(isValidSetlistDate(d)).toBe(false);
    expect(() => newSetlist('x', '31/12/2026', 1)).toThrow(/data/);
  });

  it('adiciona músicas no fim, sem repetir', () => {
    let s = addSongToSetlist(base(), 'a', 200);
    s = addSongToSetlist(s, 'b', 300);
    expect(s.musicas).toEqual(['a', 'b']);
    expect(s.updatedAt).toBe(300);
    const same = addSongToSetlist(s, 'a', 400);
    expect(same).toBe(s);
  });

  it('muda a ordem e tira músicas', () => {
    let s: Setlist = { ...base(), musicas: ['a', 'b', 'c'] };
    s = moveSong(s, 0, 2, 200);
    expect(s.musicas).toEqual(['b', 'c', 'a']);
    s = moveSong(s, 2, 1, 300);
    expect(s.musicas).toEqual(['b', 'a', 'c']);
    expect(moveSong(s, 0, -1, 400)).toBe(s);
    expect(moveSong(s, 2, 3, 400)).toBe(s);
    s = removeSongAt(s, 1, 500);
    expect(s).toMatchObject({ musicas: ['b', 'c'], updatedAt: 500 });
  });

  it('as mudanças não alteram o objeto original', () => {
    const s: Setlist = { ...base(), musicas: ['a', 'b'] };
    moveSong(s, 0, 1, 2); removeSongAt(s, 0, 2); addSongToSetlist(s, 'c', 2); renameSetlist(s, 'x', 2);
    expect(s.musicas).toEqual(['a', 'b']);
    expect(s.nome).toBe('');
  });

  it('muda o nome e a data; data inválida não muda nada', () => {
    let s = renameSetlist(base(), '  Culto da família  ', 200);
    expect(s).toMatchObject({ nome: 'Culto da família', updatedAt: 200 });
    s = setSetlistDate(s, '2026-12-06', 300);
    expect(s.data).toBe('2026-12-06');
    expect(setSetlistDate(s, '2026-12-32', 400)).toBe(s);
  });

  it('exclusão vira marca: o repertório não volta pelo outro PC', () => {
    const s = deleteSetlist({ ...base(), musicas: ['a'] }, 900);
    expect(s).toEqual({ id: 'r1', data: '2026-11-29', nome: '', musicas: [], updatedAt: 900, excluido: true });
  });
});

describe('repertório: lista e títulos', () => {
  it('lista por data, do mais novo para o mais antigo, sem os excluídos', () => {
    const list: Setlist[] = [
      newSetlist('a', '2026-11-22', 1), newSetlist('b', '2026-12-06', 1), deleteSetlist(newSetlist('c', '2026-12-31', 1), 2),
      newSetlist('d', '2026-11-29', 5), newSetlist('e', '2026-11-29', 9),
    ];
    expect(visibleSetlists(list).map((s) => s.id)).toEqual(['b', 'e', 'd', 'a']);
  });

  it('data com o dia da semana, em português', () => {
    expect(formatSetlistDate('2026-11-29')).toBe('domingo, 29/11/2026');
    expect(formatSetlistDate('2026-12-02')).toBe('quarta-feira, 02/12/2026');
  });

  it('título: o nome, ou "Culto de" + a data', () => {
    expect(setlistTitle(base())).toBe('Culto de domingo, 29/11/2026');
    expect(setlistTitle({ ...base(), nome: 'Santa Ceia' })).toBe('Santa Ceia');
  });

  it('encontra as músicas na biblioteca e conta as que foram excluídas', () => {
    const songs = [{ id: 'a', title: 'A' }, { id: 'b', title: 'B' }];
    const r = resolveSetlistSongs({ ...base(), musicas: ['b', 'x', 'a'] }, songs);
    expect(r.songs.map((s) => s.title)).toEqual(['B', 'A']);
    expect(r.missing).toBe(1);
  });

  it('lê o campo repertorios do estado da biblioteca e descarta itens inválidos', () => {
    const state = {
      songs: [],
      repertorios: [base(), { id: 'r2', data: 'xx', musicas: [] }, null, { id: 'r3', data: '2026-12-06', musicas: ['a', 7], updatedAt: 3 }],
    };
    expect(readSetlists(state)).toEqual([base(), { id: 'r3', data: '2026-12-06', nome: '', musicas: ['a'], updatedAt: 3 }]);
    expect(readSetlists({ songs: [] })).toEqual([]);
    expect(readSetlists({ songs: [], repertorios: 'x' })).toEqual([]);
  });
});

describe('repertório: arquivo da pasta do grupo', () => {
  it('arquivo com formato próprio, versão 1 e a data da versão', () => {
    const s: Setlist = { ...base(), nome: 'Ceia', musicas: ['a', 'b'] };
    const f = toSetlistFile(s);
    expect(f).toEqual({ formato: SETLIST_FILE_FORMAT, versao: 1, id: 'r1', updatedAt: 100, repertorio: { data: '2026-11-29', nome: 'Ceia', musicas: ['a', 'b'] } });
    expect(parseSetlistFile(JSON.parse(JSON.stringify(f)))).toEqual(s);
  });

  it('exclusão: o arquivo guarda só a marca', () => {
    const f = toSetlistFile(deleteSetlist(base(), 5));
    expect(f).toEqual({ formato: SETLIST_FILE_FORMAT, versao: 1, id: 'r1', updatedAt: 5, excluido: true });
    expect(parseSetlistFile(f)).toMatchObject({ id: 'r1', excluido: true, musicas: [] });
  });

  it('recusa um arquivo de outro formato', () => {
    expect(parseSetlistFile({ formato: 'slides-holyrics-pasta-grupo', versao: 1, id: 'r1', updatedAt: 1 })).toBeNull();
    expect(parseSetlistFile({ formato: SETLIST_FILE_FORMAT, versao: 1, id: 'r1' })).toBeNull();
    expect(parseSetlistFile(null)).toBeNull();
  });
});

/** Um PC com o app: banco próprio e repertórios em memória. */
function makePc(clock: { t: number }, list: Setlist[] = []) {
  const db = newDb(newFactory());
  const pc = { db, list, notes: [] as string[], folder: null as unknown as SetlistFolder };
  const host: SetlistHost = {
    setlists: () => pc.list,
    apply: (l) => { pc.list = l; },
    notify: (m) => pc.notes.push(m),
  };
  pc.folder = new SetlistFolder(db, host, { now: () => clock.t });
  return pc;
}

describe('repertório na pasta do grupo (storage/setlistFolder)', () => {
  let dir: FakeDir;
  let clock: { t: number };
  beforeEach(() => { dir = new FakeDir('Biblioteca do grupo'); clock = { t: 1_000 }; });

  it('grava 1 arquivo por repertório na subpasta repertorios/', async () => {
    const a = makePc(clock, [{ ...base(), musicas: ['a'] }, newSetlist('r2', '2026-12-06', 100)]);
    const r = await a.folder.sync(dir as any);
    expect(r.enviados).toBe(2);
    const sub = dir.dirs.get(SETLIST_DIR)!;
    expect([...sub.files.keys()].sort()).toEqual(['r1.json', 'r2.json']);
    expect(await sub.json('r1.json')).toMatchObject({ formato: SETLIST_FILE_FORMAT, id: 'r1', repertorio: { musicas: ['a'] } });
    expect(dir.files.size).toBe(0); // a raiz fica só com as músicas: a leitura das músicas não muda
  });

  it('um repertório salvo no PC A aparece no PC B', async () => {
    const a = makePc(clock, [{ ...base(), musicas: ['a', 'b'] }]);
    await a.folder.sync(dir as any);
    const b = makePc(clock);
    const r = await b.folder.sync(dir as any);
    expect(r.recebidos).toBe(1);
    expect(b.list).toEqual(a.list);
  });

  it('a mudança de 1 lado só passa para o outro, sem conflito', async () => {
    const a = makePc(clock, [base()]);
    await a.folder.sync(dir as any);
    const b = makePc(clock);
    await b.folder.sync(dir as any);
    clock.t = 2_000;
    b.list = [moveSong(addSongToSetlist(addSongToSetlist(b.list[0], 'x', 2_000), 'y', 2_000), 1, 0, 2_000)];
    expect((await b.folder.sync(dir as any)).enviados).toBe(1);
    const r = await a.folder.sync(dir as any);
    expect(r).toEqual({ recebidos: 1, enviados: 0, conflitos: 0 });
    expect(a.list[0].musicas).toEqual(['y', 'x']);
    expect(await a.folder.sync(dir as any)).toEqual({ recebidos: 0, enviados: 0, conflitos: 0 });
  });

  it('conflito: a versão mais recente vence e a outra fica num arquivo de conflito', async () => {
    const a = makePc(clock, [base()]);
    await a.folder.sync(dir as any);
    const b = makePc(clock);
    await b.folder.sync(dir as any);
    a.list = [addSongToSetlist(a.list[0], 'de-a', 2_000)];
    b.list = [addSongToSetlist(b.list[0], 'de-b', 3_000)];
    await b.folder.sync(dir as any);
    clock.t = 4_000;
    const r = await a.folder.sync(dir as any);
    expect(r.conflitos).toBe(1);
    expect(a.list[0].musicas).toEqual(['de-b']);
    const sub = dir.dirs.get(SETLIST_DIR)!;
    const conf = [...sub.files.keys()].filter((n) => n.includes('.conflito-'));
    expect(conf).toHaveLength(1);
    expect((await sub.json(conf[0])).repertorio.musicas).toEqual(['de-a']);
    expect(a.notes[0]).toMatch(/mudou em 2 PCs/);
  });

  it('exclusão num PC exclui no outro', async () => {
    const a = makePc(clock, [base()]);
    await a.folder.sync(dir as any);
    const b = makePc(clock);
    await b.folder.sync(dir as any);
    a.list = [deleteSetlist(a.list[0], 2_000)];
    await a.folder.sync(dir as any);
    await b.folder.sync(dir as any);
    expect(visibleSetlists(b.list)).toEqual([]);
    expect(b.list[0].excluido).toBe(true);
  });

  it('sem repertórios nos 2 lados, a subpasta não é criada', async () => {
    const b = makePc(clock);
    expect(await b.folder.sync(dir as any)).toEqual({ recebidos: 0, enviados: 0, conflitos: 0 });
    expect(dir.dirs.has(SETLIST_DIR)).toBe(false);
  });

  it('arquivo inválido na subpasta: é ignorado', async () => {
    const sub = await dir.getDirectoryHandle(SETLIST_DIR, { create: true });
    await sub.writeJson('r9.json', { formato: 'outro' });
    const b = makePc(clock);
    expect(await b.folder.sync(dir as any)).toEqual({ recebidos: 0, enviados: 0, conflitos: 0 });
    expect(b.list).toEqual([]);
  });
});
