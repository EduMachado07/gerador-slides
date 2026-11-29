// Teste de ponta a ponta da função 9.2 da Etapa 5: repertório do culto (D-064).
// T5.05 gerar um repertório de 3 músicas pela fila · o repertório continua depois de recarregar a página.
import fs from 'node:fs';
import { expect, test, type Page } from '@playwright/test';
import { APP_URL, TARGET } from './helpers/targets';
import { readAppLibrary } from './helpers/app';
import { listarOpfs, usarPastasOpfs } from './helpers/export';
import { esperarSalvo, importarArquivos } from './helpers/ui';
import { fixtureSong } from '../helpers/fixtures';
import { folderNameFromTitle } from '../../src/core/filenames';

test.skip(TARGET === 'v51', 'O repertório não existe na v51.');

const TITULOS = ['Repertório Alfa (fictícia)', 'Repertório Beta (fictícia)', 'Repertório Gama (fictícia)'];

/** 3 músicas de 2 slides, com fundo de cor (no CI, a cena levaria minutos: D-032, D-059). */
function arquivosDeMusica(dir: string): string[] {
  const base = fixtureSong('musica-6-slides.json');
  fs.mkdirSync(dir, { recursive: true });
  return TITULOS.map((title, i) => {
    const musica = {
      ...structuredClone(base), id: undefined, title,
      defaultBg: { type: 'color', value: ['#223344', '#442233', '#224433'][i] },
      slides: base.slides.slice(i, i + 2).map((s: any) => ({ ...structuredClone(s), bg: null })),
    };
    const p = `${dir}/musica-${i}.json`;
    fs.writeFileSync(p, JSON.stringify({ formato: 'slides-holyrics-musica', versao: 1, musica }));
    return p;
  });
}

async function irPara(page: Page, nome: string): Promise<void> {
  await page.getByRole('navigation', { name: 'Menu principal' }).getByRole('button', { name: nome }).click();
}

/** Opções da geração da fila: 1280×720, 6 s por slide, sem o slide sem letra no início. */
async function opcoesRapidas(page: Page): Promise<void> {
  await page.getByRole('list', { name: 'Lista de músicas' }).getByRole('button', { name: new RegExp('^' + TITULOS[0].replace(/[()]/g, '\\$&')) }).click();
  // A música com slides abre no passo Visual.
  await page.getByRole('navigation', { name: 'Passos da música' }).getByRole('button', { name: /Gerar/ }).click();
  await page.getByText('Opções de geração').click();
  await page.getByLabel('Resolução').selectOption('1280x720');
  await page.getByLabel('Duração de cada vídeo (s)').fill('6');
  await page.getByLabel('Slide sem letra no início').uncheck();
}

test('T5.05 gerar um repertório de 3 músicas pela fila', async ({ page }) => {
  await usarPastasOpfs(page);
  await page.goto(APP_URL);
  await expect(page.getByRole('heading', { level: 1, name: 'Músicas' })).toBeVisible();
  await importarArquivos(page, arquivosDeMusica(test.info().outputDir), false);
  await opcoesRapidas(page);

  await irPara(page, 'Repertório');
  await expect(page.getByRole('heading', { level: 1, name: 'Repertório' })).toBeVisible();
  await expect(page.getByText('Nenhum repertório ainda')).toBeVisible();
  await page.getByRole('button', { name: 'Novo repertório' }).click();
  await page.getByLabel('Data do culto').fill('2026-11-29');
  const add = page.getByLabel('Adicionar música');
  for (const t of [TITULOS[2], TITULOS[0], TITULOS[1]]) {
    await add.selectOption({ label: t });
    await page.getByRole('button', { name: 'Adicionar', exact: true }).click();
  }
  // Ordem do culto: Alfa, Beta, Gama. Gama sobe para o fim pelo teclado.
  await page.getByRole('button', { name: 'Descer ' + TITULOS[2] }).focus();
  await page.keyboard.press('Enter');
  await page.getByRole('button', { name: 'Descer ' + TITULOS[2] }).press('Enter');
  const itens = page.getByRole('list', { name: 'Músicas do repertório' }).getByRole('listitem');
  await expect(itens).toHaveCount(3);
  for (let i = 0; i < 3; i++) await expect(itens.nth(i)).toContainText(TITULOS[i]);
  await expect(page.getByRole('list', { name: 'Repertórios' })).toContainText('Culto de domingo, 29/11/2026');

  await page.getByRole('button', { name: 'Escolher pasta' }).click();
  await page.getByRole('button', { name: 'Gerar repertório' }).click();
  await expect(page.getByRole('main').getByRole('status').filter({ hasText: 'Fila terminada. 3 de 3' })).toBeVisible({ timeout: 170_000 });
  for (let i = 0; i < 3; i++) await expect(itens.nth(i)).toContainText('2 vídeos gravados');
  for (const t of TITULOS) {
    const files = await listarOpfs(page, 'Slides prontos/' + folderNameFromTitle(t));
    expect(files.filter((f) => f.endsWith('.mp4')), t).toHaveLength(2);
  }

  // O repertório fica salvo na biblioteca (registro meta) e volta depois de recarregar a página.
  await esperarSalvo(page);
  const lib = await readAppLibrary(page);
  expect(lib.repertorios).toHaveLength(1);
  expect(lib.repertorios[0]).toMatchObject({ data: '2026-11-29', nome: '' });
  const ids = lib.repertorios[0].musicas;
  expect(ids.map((id: string) => lib.songs.find((s: any) => s.id === id).title)).toEqual(TITULOS);
  await page.reload();
  await irPara(page, 'Repertório');
  await page.getByRole('button', { name: /Culto de domingo, 29\/11\/2026/ }).click();
  for (let i = 0; i < 3; i++) await expect(itens.nth(i)).toContainText(TITULOS[i]);
});

test('excluir um repertório pede confirmação e tira o repertório da lista', async ({ page }) => {
  await page.goto(APP_URL);
  await irPara(page, 'Repertório');
  await page.getByRole('button', { name: 'Novo repertório' }).click();
  await page.getByLabel('Nome (opcional)').fill('Santa Ceia');
  await page.getByLabel('Nome (opcional)').press('Enter');
  await expect(page.getByRole('list', { name: 'Repertórios' })).toContainText('Santa Ceia');
  await page.getByRole('button', { name: 'Excluir repertório' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Confirmar' }).click();
  await expect(page.getByText('Nenhum repertório ainda')).toBeVisible();
  await esperarSalvo(page);
  const lib = await readAppLibrary(page);
  expect(lib.repertorios[0]).toMatchObject({ nome: 'Santa Ceia', excluido: true });
});
