// Etapa 2 (T2.01 no navegador): o app novo migra a biblioteca que a v51 salvou no mesmo endereço.
// Antes (Etapa 1), o app novo lia e gravava a chave da v51. Agora ele copia tudo para o banco novo e não apaga o antigo.
import { expect, test } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';
import { REF_V51_URL, TARGET } from './helpers/targets';
import { FIXTURES, importFiles, openApp, readAppLibrary, readV51Library, waitSaved } from './helpers/app';
import { botaoBackupMigracao, listaMusicas } from './helpers/ui';

const DIST = path.resolve(import.meta.dirname, '..', '..', 'dist');
const TYPES: Record<string, string> = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.woff2': 'font/woff2', '.jpg': 'image/jpeg', '.png': 'image/png', '.webmanifest': 'application/manifest+json' };

test.use({ serviceWorkers: 'block' });

test('o app novo migra a biblioteca da v51, guarda o backup e não apaga o banco antigo', async ({ page }) => {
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
  const v51 = await readV51Library(page);
  expect(v51.songs).toHaveLength(21);

  await openApp(page, REF_V51_URL + 'novo/');
  for (const s of v51.songs) await expect(listaMusicas(page)).toContainText(s.title);
  expect(await readAppLibrary(page)).toEqual(v51);

  // A imagem fica como Blob no banco novo.
  const media = await page.evaluate(() => new Promise<{ n: number; blobs: boolean }>((resolve) => {
    const req = indexedDB.open('slidesAnimadosDB');
    req.onsuccess = () => {
      const r = req.result.transaction('media', 'readonly').objectStore('media').getAll();
      r.onsuccess = () => { resolve({ n: r.result.length, blobs: r.result.every((m: any) => m.blob instanceof Blob) }); req.result.close(); };
    };
  }));
  expect(media).toEqual({ n: 2, blobs: true });

  // O backup da migração fica disponível na tela de dados.
  const btn = await botaoBackupMigracao(page);
  await expect(btn).toBeVisible();
  const [download] = await Promise.all([page.waitForEvent('download'), btn.click()]);
  expect(download.suggestedFilename()).toMatch(/^backup-biblioteca-v51-\d{4}-\d{2}-\d{2}\.json$/);
  expect(JSON.parse(fs.readFileSync(await download.path(), 'utf8'))).toEqual(v51);

  // Uma música nova vai só para o banco novo. O banco da v51 continua igual.
  await importFiles(page, ['musica-6-slides.json'], false);
  await waitSaved(page);
  const after = await readAppLibrary(page);
  expect(after.songs).toHaveLength(22);
  expect(await readV51Library(page)).toEqual(v51);

  // Abrir de novo não migra outra vez: a música nova continua.
  await openApp(page, REF_V51_URL + 'novo/');
  expect(await readAppLibrary(page)).toEqual(after);

  const lib = JSON.parse(fs.readFileSync(path.join(FIXTURES, 'biblioteca-v51.json'), 'utf8'));
  expect(after.songs.slice(0, 20)).toEqual(lib.songs);
});
