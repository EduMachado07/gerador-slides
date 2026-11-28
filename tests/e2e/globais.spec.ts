// Critério 5.3: o objeto window não tem variáveis globais do app.
import { expect, test } from '@playwright/test';
import { APP_URL } from './helpers/targets';
import { openApp } from './helpers/app';

test('o app não cria variáveis globais em window', async ({ page }) => {
  // Página vazia na mesma origem: mesmo contexto seguro, sem o código do app.
  const blank = APP_URL + '__vazio.html';
  await page.route(blank, (r) => r.fulfill({ contentType: 'text/html', body: '<!doctype html><title>vazio</title>' }));
  await page.goto(blank);
  const base = new Set(await page.evaluate(() => Object.getOwnPropertyNames(window)));
  await openApp(page, APP_URL);
  await page.locator('nav.tabs button[data-view="export"]').click();
  await page.locator('nav.tabs button[data-view="songs"]').click();
  const extra = (await page.evaluate(() => Object.getOwnPropertyNames(window))).filter((n) => !base.has(n));
  expect(extra).toEqual([]);
});
