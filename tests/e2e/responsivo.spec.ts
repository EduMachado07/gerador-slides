// Layout responsivo (D-067): a interface funciona na largura de um iPhone (Safari) e no desktop.
// O Playwright usa o Chrome (regra 11) com o tamanho, a escala e o toque do iPhone 13. O teste no Safari real é manual.
import { expect, test, type Page } from '@playwright/test';
import { APP_URL, TARGET } from './helpers/targets';
import { importarArquivos, irPara } from './helpers/ui';
import { FIXTURES } from './helpers/app';
import { fixtureSong } from '../helpers/fixtures';
import path from 'node:path';

test.skip(TARGET === 'v51', 'A interface nova não existe na v51.');

const IPHONE = {
  viewport: { width: 390, height: 664 },
  screen: { width: 390, height: 844 },
  deviceScaleFactor: 3,
  isMobile: true,
  hasTouch: true,
  userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1',
};

const SONG = fixtureSong('musica-6-slides.json');
const LETRA: string = SONG.slides.map((s: any) => s.lines.map((l: any) => l.text).join('\n')).join('\n\n');

async function abrir(page: Page): Promise<void> {
  await page.goto(APP_URL);
  await expect(page.getByRole('heading', { level: 1, name: 'Músicas' })).toBeVisible();
}

/** Nenhuma parte da tela passa da largura da janela (sem rolagem para o lado). */
async function semRolagemLateral(page: Page, tela: string): Promise<void> {
  const m = await page.evaluate(() => {
    const main = document.getElementById('conteudo')!;
    return { doc: document.documentElement.scrollWidth, vw: window.innerWidth, mainSW: main.scrollWidth, mainCW: main.clientWidth };
  });
  expect(m.doc, tela + ': largura da página').toBeLessThanOrEqual(m.vw);
  expect(m.mainSW, tela + ': largura do conteúdo').toBeLessThanOrEqual(m.mainCW);
}

/** Só a área de conteúdo rola: a página não fica mais alta que a janela (sem espaço vazio embaixo do app). */
async function semRolagemDaPagina(page: Page, tela: string): Promise<void> {
  const m = await page.evaluate(() => ({ doc: document.documentElement.scrollHeight, vh: window.innerHeight }));
  expect(m.doc, tela + ': altura da página').toBeLessThanOrEqual(m.vh);
}

/** Cria a música da fixture (6 slides) e confere a altura da página nos 3 passos. */
async function conferirPassos(page: Page): Promise<void> {
  await page.getByRole('button', { name: 'Nova música' }).click();
  await page.getByLabel('Título da música').fill(SONG.title);
  await page.getByLabel('Letra da música').fill(LETRA);
  await page.getByLabel('Repetições (refrão) entram só uma vez').uncheck();
  await page.getByRole('button', { name: 'Dividir em slides' }).click();
  await expect(page.getByRole('list', { name: 'Slides' }).getByRole('listitem')).toHaveCount(6);
  await semRolagemDaPagina(page, 'Letra');
  await page.getByRole('button', { name: 'Continuar para Visual' }).click();
  await expect(page.getByRole('region', { name: 'Prévia do telão' })).toBeVisible();
  await semRolagemDaPagina(page, 'Visual');
  await page.getByRole('button', { name: 'Continuar para Gerar' }).click();
  await semRolagemDaPagina(page, 'Gerar');
}

test.describe('iPhone (390 px)', () => {
  test.use(IPHONE);

  test('o menu fica embaixo, com os 5 itens, e o conteúdo usa a largura toda', async ({ page }) => {
    await abrir(page);
    const nav = page.getByRole('navigation', { name: 'Menu principal' });
    for (const item of ['Músicas', 'Repertório', 'Cortar vídeo', 'Configurações', 'Ajuda']) {
      await expect(nav.getByRole('button', { name: item })).toBeVisible();
    }
    const box = (await nav.boundingBox())!;
    expect(box.y + box.height).toBeGreaterThan(IPHONE.viewport.height - 8);
    expect(box.width).toBeGreaterThan(IPHONE.viewport.width - 8);
    const main = (await page.locator('#conteudo').boundingBox())!;
    expect(main.width).toBeGreaterThan(IPHONE.viewport.width - 8);
    expect(main.y + main.height).toBeLessThanOrEqual(box.y + 1);
  });

  test('nenhuma tela rola para o lado', async ({ page }) => {
    await abrir(page);
    await semRolagemLateral(page, 'Músicas');
    for (const item of ['Repertório', 'Cortar vídeo', 'Configurações', 'Ajuda'] as const) {
      await page.getByRole('navigation', { name: 'Menu principal' }).getByRole('button', { name: item }).click();
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
      await semRolagemLateral(page, item);
    }
    await irPara(page, 'Configurações');
    await page.getByRole('tab', { name: 'Pastas e dados' }).click();
    await semRolagemLateral(page, 'Configurações → Pastas e dados');

    await irPara(page, 'Músicas');
    await page.getByRole('button', { name: 'Nova música' }).click();
    await page.getByLabel('Título da música').fill(SONG.title);
    await page.getByLabel('Letra da música').fill(LETRA);
    await page.getByRole('button', { name: 'Dividir em slides' }).click();
    await expect(page.getByRole('list', { name: 'Slides' }).getByRole('listitem').first()).toBeVisible();
    await semRolagemLateral(page, 'Letra');
    await page.getByRole('button', { name: 'Continuar para Visual' }).click();
    await expect(page.getByRole('region', { name: 'Prévia do telão' })).toBeVisible();
    await semRolagemLateral(page, 'Visual');
    await page.getByRole('button', { name: 'Continuar para Gerar' }).click();
    await semRolagemLateral(page, 'Gerar');
  });

  test('a tela da música não deixa espaço vazio embaixo do app', async ({ page }) => {
    await abrir(page);
    await semRolagemDaPagina(page, 'Músicas');
    await conferirPassos(page);
  });

  test('os campos de texto usam fonte de 16 px (o Safari não dá zoom ao tocar)', async ({ page }) => {
    await abrir(page);
    const tam = async (sel: string) => page.locator(sel).first().evaluate((el) => parseFloat(getComputedStyle(el).fontSize));
    expect(await tam('#busca-musica')).toBeGreaterThanOrEqual(16);
    expect(await tam('select')).toBeGreaterThanOrEqual(16);
    await page.getByRole('button', { name: 'Nova música' }).click();
    expect(await page.getByLabel('Letra da música').evaluate((el) => parseFloat(getComputedStyle(el).fontSize))).toBeGreaterThanOrEqual(16);
  });

  test('a barra das músicas marcadas fica acima do menu e não cobre a lista', async ({ page }) => {
    await abrir(page);
    await page.getByRole('list', { name: 'Lista de músicas' }).getByRole('checkbox').first().check();
    const barra = page.getByRole('status').filter({ hasText: 'música marcada' });
    await expect(barra).toBeVisible();
    const b = (await barra.boundingBox())!;
    const nav = (await page.getByRole('navigation', { name: 'Menu principal' }).boundingBox())!;
    expect(b.y + b.height).toBeLessThanOrEqual(nav.y + 1);
    await semRolagemLateral(page, 'Músicas com a barra');
  });
});

test.describe('desktop', () => {
  test.use({ viewport: { width: 1400, height: 520 } });

  test('sem música marcada, o fim da lista não tem espaço vazio', async ({ page }) => {
    await abrir(page);
    await importarArquivos(page, [path.join(FIXTURES, 'biblioteca-v51.json')]);
    const itens = page.getByRole('list', { name: 'Lista de músicas' }).getByRole('listitem');
    await expect(itens.nth(2)).toBeVisible();
    const folga = await page.evaluate(() => {
      const main = document.getElementById('conteudo')!;
      main.scrollTop = main.scrollHeight;
      const lista = document.querySelector('[aria-label="Lista de músicas"]')!;
      return { rola: main.scrollHeight > main.clientHeight, folga: main.getBoundingClientRect().bottom - lista.getBoundingClientRect().bottom };
    });
    expect(folga.rola).toBe(true);
    expect(folga.folga).toBeLessThanOrEqual(32);
  });

  test('a tela da música não deixa espaço vazio embaixo do app', async ({ page }) => {
    await abrir(page);
    await conferirPassos(page);
  });

  test('o menu continua na lateral, com 240 px', async ({ page }) => {
    await abrir(page);
    const nav = (await page.locator('aside').boundingBox())!;
    expect(nav.x).toBe(0);
    expect(nav.width).toBe(240);
    await expect(page.locator('#estado-salvamento')).toBeVisible();
  });
});
