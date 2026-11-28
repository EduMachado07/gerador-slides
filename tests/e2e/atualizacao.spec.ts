// Checklist 5.4: ver o aviso "Nova versão disponível" depois de um deploy.
import { expect, test } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';
import { APP_URL, TARGET } from './helpers/targets';
import { openApp } from './helpers/app';

const SW = path.resolve(import.meta.dirname, '..', '..', 'dist', 'sw.js');

test('aviso "Nova versão disponível" depois de uma publicação nova', async ({ page }) => {
  test.skip(TARGET === 'v51', 'A v51 é servida da tag; o teste muda o dist/sw.js do build.');
  await openApp(page, APP_URL);
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
    if (!navigator.serviceWorker.controller) await new Promise((r) => navigator.serviceWorker.addEventListener('controllerchange', r, { once: true }));
  });
  await page.reload();
  await openApp(page, APP_URL);
  await expect(page.locator('#updateBar')).not.toHaveClass(/show/);

  // Publicação nova: o sw.js do site muda de versão (o vite preview lê o arquivo do disco).
  const original = fs.readFileSync(SW, 'utf8');
  const novo = original.replace(/const VERSAO = (['"])([^'"]+)\1/, "const VERSAO = '$2-nova'");
  expect(novo).not.toBe(original);
  try {
    fs.writeFileSync(SW, novo);
    await page.evaluate(async () => { await (await navigator.serviceWorker.getRegistration())!.update(); });
    await expect(page.locator('#updateBar')).toHaveClass(/show/, { timeout: 15_000 });
  } finally {
    fs.writeFileSync(SW, original);
  }
});
