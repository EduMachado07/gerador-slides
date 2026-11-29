/**
 * Driver da interface nos testes de ponta a ponta (Etapa 4, D-054 e D-059).
 * O mesmo teste roda na v51 (`E2E_TARGET=v51`, tela da v51) e no app (interface nova de 3 passos).
 * Cada função faz a mesma ação nas 2 interfaces. O tipo da página vem do endereço aberto em `openApp`.
 */
import { expect, type Locator, type Page } from '@playwright/test';
import { TARGET, URLS } from './targets';

export type Kind = 'v51' | 'app';
const kinds = new WeakMap<Page, Kind>();

/** A v51 fica na raiz da porta 4174; o build novo em `/novo/` (teste da migração) e na porta 4173. */
export function kindOfUrl(url: string): Kind {
  return url.startsWith(URLS.v51) && !url.slice(URLS.v51.length).startsWith('novo') ? 'v51' : 'app';
}
export function setKind(page: Page, k: Kind): void { kinds.set(page, k); }
export function kind(page: Page): Kind { return kinds.get(page) || (TARGET === 'v51' ? 'v51' : 'app'); }

/* ---- navegação ---- */

const menu = (page: Page) => page.getByRole('navigation', { name: 'Menu principal' });
export async function irPara(page: Page, item: 'Músicas' | 'Configurações' | 'Ajuda'): Promise<void> {
  await menu(page).getByRole('button', { name: item }).click();
  await expect(page.getByRole('heading', { level: 1, name: item === 'Ajuda' ? 'Ajuda' : item })).toBeVisible();
}
export async function abrirDados(page: Page): Promise<void> {
  await irPara(page, 'Configurações');
  await page.getByRole('tab', { name: 'Pastas e dados' }).click();
}
/** Troca de tela e volta (teste de variáveis globais). */
export async function navegar(page: Page): Promise<void> {
  if (kind(page) === 'v51') {
    await page.locator('nav.tabs button[data-view="export"]').click();
    await page.locator('nav.tabs button[data-view="songs"]').click();
  } else {
    await irPara(page, 'Configurações');
    await irPara(page, 'Músicas');
  }
}

/** Abre o app e espera a lista de músicas (a biblioteca já lida). */
export async function esperarPronto(page: Page): Promise<void> {
  if (kind(page) === 'v51') {
    await expect(page.locator('#songsList')).toBeVisible();
    await page.waitForFunction(() => document.querySelectorAll('#songsList > *').length > 0);
  } else {
    await expect(page.getByRole('heading', { level: 1, name: 'Músicas' })).toBeVisible();
    await expect(page.getByRole('list', { name: 'Lista de músicas' }).or(page.getByRole('heading', { name: 'Nenhuma música ainda' }))).toBeVisible();
  }
}

/** Lista de músicas (para conferir os títulos). No app, abre a tela Músicas. */
export function listaMusicas(page: Page): Locator {
  return kind(page) === 'v51' ? page.locator('#songsList') : page.getByRole('list', { name: 'Lista de músicas' });
}

/** Botão "Confirmar" do diálogo de confirmação. */
export function confirmar(page: Page): Locator {
  return kind(page) === 'v51' ? page.locator('#confirmModal.show #confirmOk') : page.getByRole('dialog').getByRole('button', { name: 'Confirmar' });
}

/** Importa arquivos (biblioteca ou músicas) e confirma o diálogo, quando ele aparece. */
export async function importarArquivos(page: Page, paths: string[], confirm = true): Promise<void> {
  if (kind(page) === 'v51') {
    await page.locator('#importFile').setInputFiles(paths);
    if (confirm) {
      await expect(page.locator('#confirmModal')).toHaveClass(/show/);
      await page.locator('#confirmOk').click();
    }
    return;
  }
  await abrirDados(page);
  await page.locator('input[type=file][multiple]').setInputFiles(paths);
  if (confirm) await confirmar(page).click();
  await expect(page.locator('#avisos')).toContainText(/importad/i);
  await irPara(page, 'Músicas');
}

/** Espera o salvamento (atraso de 400 ms da v51). */
export async function esperarSalvo(page: Page): Promise<void> {
  const el = kind(page) === 'v51' ? page.locator('#saveStatus') : page.locator('#estado-salvamento');
  await expect(el).toHaveText('salvo ✓', { timeout: 10_000 });
}

/** Cria a música, divide a letra e salva (T1.07). Devolve os itens da lista de slides. */
export async function criarMusica(page: Page, titulo: string, letra: string, porSlide: string): Promise<Locator> {
  if (kind(page) === 'v51') {
    await page.locator('#btnNewSong').click();
    await expect(page.locator('#view-songEditor')).toHaveClass(/active/);
    await page.locator('#songTitleInput').fill(titulo);
    await page.locator('#rawLyrics').fill(letra);
    await page.locator('#splitPerSlide').selectOption(porSlide);
    await page.locator('#btnSplitLyrics').click();
    const rows = page.locator('#slidesEditorList .slideRow');
    await rows.first().waitFor();
    await page.locator('#btnSaveSong').click();
    return rows;
  }
  await page.getByRole('button', { name: 'Nova música' }).click();
  await page.getByLabel('Título da música').fill(titulo);
  await page.getByLabel('Letra da música').fill(letra);
  await page.getByRole('radio', { name: porSlide, exact: true }).check({ force: true });
  await page.getByRole('button', { name: 'Dividir em slides' }).click();
  return page.getByRole('list', { name: 'Slides' }).getByRole('listitem');
}

/** Exclui a música pela lista (com a confirmação). */
export async function excluirMusica(page: Page, id: string, titulo: string): Promise<void> {
  if (kind(page) === 'v51') await page.locator(`#songsList .btn-del[data-id="${id}"]`).click();
  else await page.getByRole('button', { name: 'Excluir ' + titulo, exact: true }).click();
  await confirmar(page).click();
}

/* ---- pastas ---- */

function cartao(page: Page, nome: string): Locator { return page.getByRole('region', { name: nome }); }

/** Escolhe a pasta dos fundos em vídeo e espera a leitura de `n` vídeo(s). */
export async function escolherPastaFundos(page: Page, n: number): Promise<void> {
  if (kind(page) === 'v51') {
    await page.locator('#btnFundosPick').click();
    await expect(page.locator('#fundosStatus')).toContainText(String(n), { timeout: 20_000 });
    return;
  }
  await abrirDados(page);
  await cartao(page, 'Pasta de fundos em vídeo').getByRole('button', { name: 'Escolher' }).click();
  await expect(cartao(page, 'Pasta de fundos em vídeo')).toContainText(n + ' vídeo(s)', { timeout: 20_000 });
  await irPara(page, 'Músicas');
}

/** Escolhe a pasta "Slides prontos". */
export async function escolherSlidesProntos(page: Page): Promise<void> {
  if (kind(page) === 'v51') {
    await page.locator('nav.tabs button[data-view="export"]').click();
    await page.locator('#btnPickExportFolder').click();
    await expect(page.locator('#exportFolderStatus')).toContainText('Slides prontos');
    return;
  }
  await abrirDados(page);
  await cartao(page, 'Slides prontos').getByRole('button', { name: 'Escolher' }).click();
  await expect(cartao(page, 'Slides prontos')).toContainText('Os vídeos vão para');
  await irPara(page, 'Músicas');
}

/** Liga a biblioteca do grupo (pasta). */
export async function escolherPastaGrupo(page: Page): Promise<void> {
  if (kind(page) === 'v51') { await page.locator('#btnGrupoPick').click(); return; }
  await abrirDados(page);
  await cartao(page, 'Biblioteca do grupo').getByRole('button', { name: 'Escolher pasta do grupo' }).click();
}
/** Estado da biblioteca do grupo: contém "ligada" quando conectada. */
export async function esperarGrupoLigado(page: Page): Promise<void> {
  if (kind(page) === 'v51') { await expect(page.locator('#grupoStatus')).toContainText('ligada ✓'); return; }
  await abrirDados(page);
  await expect(cartao(page, 'Biblioteca do grupo')).toContainText('ligada');
  await irPara(page, 'Músicas');
}

/** Botão "Backup da migração" (tela de dados). */
export async function botaoBackupMigracao(page: Page): Promise<Locator> {
  if (kind(page) === 'v51') return page.locator('#btnBackupV51');
  await abrirDados(page);
  return page.getByRole('button', { name: 'Backup da migração' });
}

/** Aviso "Nova versão disponível". */
export async function esperarAvisoVersao(page: Page, visivel: boolean, timeout = 15_000): Promise<void> {
  if (kind(page) === 'v51') {
    const bar = page.locator('#updateBar');
    if (visivel) await expect(bar).toHaveClass(/show/, { timeout }); else await expect(bar).not.toHaveClass(/show/);
    return;
  }
  const aviso = page.getByText('Nova versão disponível.');
  if (visivel) await expect(aviso).toBeVisible({ timeout }); else await expect(aviso).toHaveCount(0);
}

/** Miniaturas das cenas no seletor de fundo. */
export async function miniaturasCenas(page: Page): Promise<Locator> {
  if (kind(page) === 'v51') {
    await page.locator('#btnNewSong').click();
    return page.locator('#songBgControl img');
  }
  await irPara(page, 'Configurações');
  await page.getByRole('tablist', { name: 'Fundo padrão' }).getByRole('tab', { name: 'Cenas' }).click();
  return page.locator('img[src*="thumbs/"]');
}
