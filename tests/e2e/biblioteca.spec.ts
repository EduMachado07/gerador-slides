// T1.07 — criar, dividir, salvar e recarregar. T1.09 — importar a biblioteca exportada pela v51.
import { expect, test } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';
import { APP_URL } from './helpers/targets';
import { FIXTURES, importFiles, openApp, readLibrary, waitSaved } from './helpers/app';
import { criarMusica, listaMusicas } from './helpers/ui';

const LETRA = 'Cedo a luz vem sobre o *vale*\ne o caminho fica claro\n\nPasso a passo sigo em frente\ncom a esperança no peito\nmais um verso aqui';

test('T1.07 criar música, dividir, salvar e recarregar: a música não muda', async ({ page }) => {
  await openApp(page, APP_URL);
  // Na v51, o botão "Salvar"; no app, o salvamento automático.
  const slides = await criarMusica(page, 'Música de Teste E2E', LETRA, '2');
  await expect(slides).toHaveCount(3);
  await waitSaved(page);

  const before = await readLibrary(page);
  const song = before.songs.find((s: any) => s.title === 'Música de Teste E2E');
  expect(song).toBeTruthy();
  expect(song.slides.map((s: any) => s.lines.map((l: any) => l.text))).toEqual([
    ['Cedo a luz vem sobre o', 'vale', 'e o caminho fica claro'],
    ['Passo a passo sigo em frente', 'com a esperança no peito'],
    ['mais um verso aqui'],
  ]);

  await page.reload();
  await openApp(page, APP_URL);
  await expect(listaMusicas(page)).toContainText('Música de Teste E2E');
  const after = await readLibrary(page);
  expect(after).toEqual(before);
});

test('T1.09 importar biblioteca-v51.json: 20 músicas com os mesmos slides', async ({ page }) => {
  const lib = JSON.parse(fs.readFileSync(path.join(FIXTURES, 'biblioteca-v51.json'), 'utf8'));
  await openApp(page, APP_URL);
  await importFiles(page, ['biblioteca-v51.json']);
  await waitSaved(page);
  const saved = await readLibrary(page);
  expect(saved.songs).toHaveLength(20);
  expect(saved).toEqual(lib);
  for (const s of lib.songs) await expect(listaMusicas(page)).toContainText(s.title);

  await page.reload();
  await openApp(page, APP_URL);
  expect(await readLibrary(page)).toEqual(lib);
});
