// @vitest-environment jsdom
// iPhone com Safari (D-068): sem showDirectoryPicker, as 3 funções de pasta usam compartilhar, <input type="file"> e o backup.
// O desktop (Chrome/Edge, com showDirectoryPicker) fica igual: os testes "desktop" carregam os módulos com a função presente.
import 'fake-indexeddb/auto';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';

const toastSpy = vi.fn();
vi.mock('../../src/ui/dom.js', async (orig) => ({ ...(await orig<any>()), toast: (t: string) => toastSpy(t) }));
/* O repertório no iPhone: a geração e o ZIP são simulados (o vídeo de verdade é testado no Playwright). */
const runGenSpy = vi.fn();
const zipSpy = vi.fn(async () => {});
vi.mock('../../src/export/generate.js', async (orig) => ({ ...(await orig<any>()), runGenerate: (o: any) => runGenSpy(o) }));
vi.mock('../../src/export/queue.js', async (orig) => ({ ...(await orig<any>()), downloadZip: () => zipSpy() }));

function video(rel: string, size = 10): File {
  const name = rel.split('/').pop()!;
  const f = new File([new Uint8Array(size)], name, { type: 'video/mp4' });
  Object.defineProperty(f, 'webkitRelativePath', { value: rel.includes('/') ? rel : '' });
  return f;
}

/** Carrega os módulos de novo, com ou sem showDirectoryPicker (FS_OK é lido quando o módulo carrega). */
async function load(desktop: boolean) {
  vi.resetModules();
  if (desktop) (window as any).showDirectoryPicker = vi.fn(async () => { throw Object.assign(new Error('x'), { name: 'AbortError' }); });
  else delete (window as any).showDirectoryPicker;
  const folder = await import('../../src/export/folder.js');
  const fundos = await import('../../src/storage/fundos.js');
  const system = await import('../../src/app/services/system');
  return { folder, fundos, system };
}

beforeEach(() => { toastSpy.mockClear(); });
afterEach(() => { delete (window as any).showDirectoryPicker; delete (navigator as any).share; delete (navigator as any).canShare; });

describe('Slides prontos sem pasta: "Salvar em Arquivos" de 1 música', () => {
  it('manda só os MP4 da lista recebida, com o nome de cada um', async () => {
    const { folder } = await load(false);
    expect(folder.FS_OK).toBe(false);
    const share = vi.fn(async () => {});
    Object.assign(navigator, { share, canShare: () => true });
    const items = [
      { name: '01_SLIDE_01.mp4', folder: 'Canção A', blob: new Blob(['a'], { type: 'video/mp4' }) },
      { name: '02_SLIDE_02.mp4', folder: 'Canção A', blob: new Blob(['b'], { type: 'video/mp4' }) },
      { name: '03_SLIDE_03.mp4', folder: 'Canção A', saved: true },
    ];
    expect(await folder.shareSongVideos(items, 'Canção A')).toBe('shared');
    const arg = (share.mock.calls[0] as any)[0];
    expect(arg.files.map((f: File) => f.name)).toEqual(['01_SLIDE_01.mp4', '02_SLIDE_02.mp4']);
    expect(arg.files[0].type).toBe('video/mp4');
  });

  it('sem compartilhar arquivos: devolve "unsupported" (quem chama baixa o ZIP)', async () => {
    const { folder } = await load(false);
    const items = [{ name: 'a.mp4', blob: new Blob(['a']) }];
    expect(await folder.shareSongVideos(items, 't')).toBe('unsupported');
    Object.assign(navigator, { share: vi.fn(), canShare: () => false });
    expect(await folder.shareSongVideos(items, 't')).toBe('unsupported');
    expect((navigator as any).share).not.toHaveBeenCalled();
  });

  it('o usuário fecha a folha: "cancel"; nenhum vídeo: "empty"', async () => {
    const { folder } = await load(false);
    Object.assign(navigator, { share: vi.fn(async () => { throw Object.assign(new Error('x'), { name: 'AbortError' }); }), canShare: () => true });
    expect(await folder.shareSongVideos([{ name: 'a.mp4', blob: new Blob(['a']) }], 't')).toBe('cancel');
    expect(await folder.shareSongVideos([{ name: 'a.mp4', saved: true }], 't')).toBe('empty');
  });
});

describe('Pasta de fundos sem showDirectoryPicker', () => {
  it('índice dos File escolhidos: caminho relativo, só vídeos, sem ocultos e até 3 subpastas', async () => {
    const { fundos } = await load(false);
    const r = fundos.fundosIndexFromFiles([
      video('Fundos/Cruz Azul.mp4', 5), video('Fundos/natureza/Lago.mov'), video('Fundos/abstrato/Luz.webm'),
      video('Fundos/leia-me.txt'), video('Fundos/.oculto.mp4'), video('Fundos/a/b/c/d/Fundo.mp4'), video('Fundos/a/b/c/Fundo3.mp4'),
    ]);
    expect(r.name).toBe('Fundos');
    expect(r.index.map((e: any) => e.p)).toEqual(['a/b/c/Fundo3.mp4', 'abstrato/Luz.webm', 'Cruz Azul.mp4', 'natureza/Lago.mov']);
    expect(r.index.find((e: any) => e.p === 'Cruz Azul.mp4')).toMatchObject({ n: 'Cruz Azul.mp4', k: 'cruz azul', s: 5 });
    // Sem webkitdirectory (só "multiple"): o caminho é o nome do arquivo.
    const solto = fundos.fundosIndexFromFiles([video('Solto.mp4')]);
    expect(solto.index.map((e: any) => e.p)).toEqual(['Solto.mp4']);
    expect(solto.name).toBe('Vídeos escolhidos');
  });

  it('"Escolher" abre o <input type="file"> com webkitdirectory, e o vídeo é lido da memória, sem guardar handle', async () => {
    const { fundos, system } = await load(false);
    const sem = system.pastaState();
    expect(sem.status).toBe('sem-pasta');
    expect(sem.note).toContain('escolha os vídeos de novo');
    Object.defineProperty(HTMLInputElement.prototype, 'webkitdirectory', { configurable: true, writable: true, value: false });
    let input: HTMLInputElement | null = null;
    const click = vi.spyOn(HTMLInputElement.prototype, 'click').mockImplementation(function (this: HTMLInputElement) { input = this; });
    try {
      const done = fundos.fundosChooseFolder();
      // O input abre ainda dentro do toque (sem await antes).
      expect(click).toHaveBeenCalledTimes(1);
      expect(input!.type).toBe('file');
      expect(input!.multiple).toBe(true);
      expect(input!.accept).toBe('video/*');
      expect((input as any).webkitdirectory).toBe(true);
      const f = video('Fundos/Cruz.mp4');
      Object.defineProperty(input!, 'files', { value: [f] });
      input!.dispatchEvent(new Event('change'));
      expect(await done).toBe(true);
      expect(fundos.fundos.handle).toMatchObject({ kind: 'arquivos', name: 'Fundos' });
      expect(await fundos.fundosGetFile('Cruz.mp4')).toBe(f);
      expect(await fundos.fundosEnsurePerm()).toBe(true);
      await expect(fundos.fundosGetFile('Outro.mp4')).rejects.toThrow('não está entre os vídeos escolhidos');
      const db = await import('../../src/storage/db.js');
      expect(await db.dbGet('fundosDirHandle')).toBeFalsy();
      expect(await db.dbGet('fundosIndex')).toBeFalsy();
      const st = system.pastaState();
      expect(st.status).toBe('pronta');
      expect(st.folderName).toBe('Fundos');
      expect(st.entries.map((e) => e.path)).toEqual(['Cruz.mp4']);
      expect(st.note).toBeTruthy();
      expect(toastSpy.mock.calls.at(-1)![0]).toContain('escolha os vídeos de novo');
    } finally {
      click.mockRestore();
      delete (HTMLInputElement.prototype as any).webkitdirectory;
    }
  });

  it('sem webkitdirectory no navegador: o input fica só com "multiple"', async () => {
    const { fundos } = await load(false);
    let input: HTMLInputElement | null = null;
    const click = vi.spyOn(HTMLInputElement.prototype, 'click').mockImplementation(function (this: HTMLInputElement) { input = this; });
    try {
      const done = fundos.fundosChooseFolder();
      expect('webkitdirectory' in input!).toBe(false);
      expect(input!.multiple).toBe(true);
      input!.dispatchEvent(new Event('cancel'));
      expect(await done).toBe(false);
      expect(fundos.fundos.handle).toBeNull();
    } finally { click.mockRestore(); }
  });

  it('desktop: pastaState e "Escolher" continuam com showDirectoryPicker', async () => {
    const { fundos, system } = await load(true);
    const st = system.pastaState();
    expect(st).toMatchObject({ status: 'sem-pasta', entries: [] });
    expect(st.note).toBeUndefined();
    const click = vi.spyOn(HTMLInputElement.prototype, 'click');
    expect(await fundos.fundosChooseFolder()).toBe(false);
    expect((window as any).showDirectoryPicker).toHaveBeenCalledWith({ id: 'fundosvideo', mode: 'read', startIn: 'videos' });
    expect(click).not.toHaveBeenCalled();
    click.mockRestore();
  });
});

describe('Pasta do grupo sem showDirectoryPicker', () => {
  it('"Escolher pasta do grupo" avisa que só funciona no computador e manda para o backup', async () => {
    const { system } = await load(false);
    await system.groupPick();
    expect(toastSpy).toHaveBeenCalledWith(system.GROUP_PHONE_MSG);
    expect(system.GROUP_PHONE_MSG).toContain('só funciona no computador');
    expect(system.GROUP_PHONE_MSG).toContain('Exportar backup');
    expect(toastSpy.mock.calls.flat().join(' ')).not.toContain('Use o Chrome');
  });

  it('desktop: abre o showDirectoryPicker da pasta do grupo, como antes', async () => {
    const { system } = await load(true);
    await system.groupPick();
    expect((window as any).showDirectoryPicker).toHaveBeenCalledWith({ id: 'bibliotecagrupo', mode: 'readwrite', startIn: 'documents' });
    expect(toastSpy).not.toHaveBeenCalled();
  });

  it('o painel Pastas e dados mostra no iPhone os fundos, o aviso do grupo e o Exportar/Importar', async () => {
    await load(false);
    const { DataPanel } = await import('../../src/app/screens/DataPanel');
    render(<DataPanel />);
    expect(screen.getByText(/só funciona no computador/)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Escolher pasta do grupo/ })).toBeNull();
    expect(screen.getByRole('button', { name: /Exportar backup/ })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Importar/ })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Pasta de fundos em vídeo' })).toBeInTheDocument();
    expect(screen.queryByText(/Use o Google Chrome/)).toBeNull();
  });
});

describe('Repertório sem pasta: "Gerar" e "Salvar em Arquivos", uma música por vez', () => {
  const songA = { id: 'a', title: 'Canção A (fictícia)', slides: [{ id: 's1', lines: [{ text: 'Linha fictícia um' }] }] };
  const songB = { id: 'b', title: 'Canção B (fictícia)', slides: [{ id: 's2', lines: [{ text: 'Linha fictícia dois' }] }] };

  /* A música que a geração simulada "grava": o mock de queue.js guarda o store da 1ª carga, então o teste diz qual é. */
  let nextSong = songA;
  async function gerar(setlists: any, s: any, song: any) { nextSong = song; await setlists.generateSetlistSong(s, song); }
  async function loadSetlists() {
    await load(false);
    const results = await import('../../src/export/results.js');
    const { folderNameFromTitle } = await import('../../src/core/filenames');
    const setlists = await import('../../src/app/services/setlists');
    runGenSpy.mockReset();
    runGenSpy.mockImplementation(async () => {
      results.clearExportResults();
      const folder = folderNameFromTitle(nextSong.title);
      results.exportResults.push({ name: '01_SLIDE_01.mp4', folder, blob: new Blob(['v'], { type: 'video/mp4' }) } as any);
      return { made: 1, total: 1, cancelled: false };
    });
    zipSpy.mockClear();
    return { results, setlists };
  }

  it('gera 1 música, manda os MP4 dela e solta a memória', async () => {
    const { results, setlists } = await loadSetlists();
    const s = { id: 'r1', data: '2026-11-29', musicas: ['a', 'b'] } as any;
    await gerar(setlists, s, songA);
    expect(runGenSpy).toHaveBeenCalledWith({});
    expect(setlists.phoneRun.state.a.status).toBe('pronto');
    const share = vi.fn(async () => {});
    Object.assign(navigator, { share, canShare: () => true });
    await setlists.saveSetlistSong(songA);
    expect(share).toHaveBeenCalledTimes(1);
    expect((share.mock.calls[0] as any)[0].files.map((f: File) => f.name)).toEqual(['01_SLIDE_01.mp4']);
    expect(results.exportResults).toHaveLength(0);
    expect(setlists.phoneRun.state.a.status).toBe('salvo');
  });

  it('gerar outra música tira a anterior da memória; sem compartilhar arquivos, baixa o ZIP', async () => {
    const { results, setlists } = await loadSetlists();
    const s = { id: 'r1', data: '2026-11-29', musicas: ['a', 'b'] } as any;
    await gerar(setlists, s, songA);
    await gerar(setlists, s, songB);
    expect(setlists.phoneRun.state.a).toBeUndefined();
    expect(setlists.phoneRun.state.b.status).toBe('pronto');
    expect(results.exportResults).toHaveLength(1);
    Object.assign(navigator, { share: vi.fn(), canShare: () => false });
    await setlists.saveSetlistSong(songB);
    expect(zipSpy).toHaveBeenCalledTimes(1);
    expect((navigator as any).share).not.toHaveBeenCalled();
  });

  it('"Gerar repertório" inteiro não roda sem pasta: avisa para gerar uma por vez', async () => {
    const { setlists } = await loadSetlists();
    const state = await import('../../src/app/state');
    await setlists.generateSetlist({ id: 'r1', data: '2026-11-29', musicas: ['a', 'b'] } as any);
    expect(runGenSpy).not.toHaveBeenCalled();
    expect(state.ui.toasts.map((t: any) => t.text)).toContain(setlists.PHONE_SETLIST_MSG);
  });
});
