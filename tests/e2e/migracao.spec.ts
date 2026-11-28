// Tarefa 12 da Etapa 1: o app novo lê a biblioteca que a v51 salvou no mesmo endereço (slideStudioDB / kv / library).
import { expect, test } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';
import { REF_V51_URL, TARGET } from './helpers/targets';
import { FIXTURES, importFiles, openApp, readLibrary, waitSaved } from './helpers/app';

const DIST = path.resolve(import.meta.dirname, '..', '..', 'dist');
const TYPES: Record<string, string> = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.woff2': 'font/woff2', '.jpg': 'image/jpeg', '.png': 'image/png', '.webmanifest': 'application/manifest+json' };

test.use({ serviceWorkers: 'block' });

test('o app novo abre a biblioteca salva pela v51 no mesmo endereço', async ({ page }) => {
  test.skip(TARGET === 'v51', 'Compara a v51 com o build novo.');
  // O build novo fica em /novo/ na mesma origem da v51: mesmo IndexedDB.
  await page.route(REF_V51_URL + 'novo/**', (route) => {
    let rel = decodeURIComponent(new URL(route.request().url()).pathname.replace(/^\/novo\/?/, ''));
    if (!rel) rel = 'index.html';
    const file = path.join(DIST, rel);
    if (!file.startsWith(DIST) || !fs.existsSync(file)) return route.fulfill({ status: 404, body: '' });
    return route.fulfill({ contentType: TYPES[path.extname(file)] || 'application/octet-stream', body: fs.readFileSync(file) });
  });

  await openApp(page, REF_V51_URL);
  await importFiles(page, ['biblioteca-v51.json']);
  await waitSaved(page);
  await importFiles(page, ['musica-imagem-base64.json'], false);
  await waitSaved(page);
  const saved = await readLibrary(page);
  expect(saved.songs).toHaveLength(21);

  await openApp(page, REF_V51_URL + 'novo/');
  expect(await readLibrary(page)).toEqual(saved);
  for (const s of saved.songs) await expect(page.locator('#songsList')).toContainText(s.title);

  // O app novo carrega a música na aba Exportar.
  await page.locator('nav.tabs button[data-view="export"]').click();
  await page.locator('#exportSourcePick').selectOption({ label: 'Jardim de Inverno (fictício)' });
  await page.locator('#btnLoadProgram').click();
  await expect(page.locator('#exportCueList .cueItem[data-idx]')).toHaveCount(2);

  // O app novo salva no mesmo formato, e a v51 continua lendo.
  await page.locator('nav.tabs button[data-view="songs"]').click();
  await importFiles(page, ['musica-6-slides.json'], false);
  await waitSaved(page);
  const afterNew = await readLibrary(page);
  expect(afterNew.songs).toHaveLength(22);
  await openApp(page, REF_V51_URL);
  expect(await readLibrary(page)).toEqual(afterNew);
  await expect(page.locator('#songsList')).toContainText('Canção da Manhã (fictícia)');

  const lib = JSON.parse(fs.readFileSync(path.join(FIXTURES, 'biblioteca-v51.json'), 'utf8'));
  expect(afterNew.songs.slice(0, 20)).toEqual(lib.songs);
});
