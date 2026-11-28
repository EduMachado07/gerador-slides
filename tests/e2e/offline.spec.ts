// T1.10 — abrir offline depois da primeira visita: o app abre com fontes e cenas.
import { expect, test } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';
import { APP_URL, TARGET } from './helpers/targets';
import { openApp } from './helpers/app';

const FONTS = ['Anton', 'Bebas Neue', 'Great Vibes', 'Alex Brush', 'Montserrat', 'Cinzel', 'Inter'];
const PUBLIC = path.resolve(import.meta.dirname, '..', '..', 'public');

test('T1.10 abrir offline depois da primeira visita', async ({ page, context }) => {
  await openApp(page, APP_URL);
  // Só a primeira visita: espera o service worker instalar e assumir a página.
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
    if (!navigator.serviceWorker.controller) await new Promise((r) => navigator.serviceWorker.addEventListener('controllerchange', r, { once: true }));
  });

  await context.setOffline(true);
  await page.reload();
  await openApp(page, APP_URL);
  const fonts = await page.evaluate(async (names) => {
    const out: Record<string, boolean> = {};
    for (const n of names) {
      try { await document.fonts.load(`400 40px "${n}"`); } catch {}
      out[n] = [...document.fonts].some((f) => f.family.replace(/["']/g, '') === n && f.status === 'loaded');
    }
    return out;
  }, FONTS);
  for (const n of FONTS) expect(fonts[n], n).toBe(true);

  // Miniaturas das cenas: o seletor de fundo de uma música nova.
  await page.locator('#btnNewSong').click();
  const thumbs = page.locator('#songBgControl img');
  if (await thumbs.count()) {
    const ok = await thumbs.evaluateAll((imgs) => Promise.all((imgs as HTMLImageElement[]).map((im) => im.decode().then(() => im.naturalWidth > 0, () => false))));
    expect(ok.every(Boolean)).toBe(true);
  }
  await context.setOffline(false);
});

test('T1.10 o cache do service worker tem todas as fontes e miniaturas', async ({ page }) => {
  test.skip(TARGET === 'v51', 'Na v51 as fontes e as miniaturas ficam dentro do index.html.');
  await openApp(page, APP_URL);
  await page.evaluate(async () => { await navigator.serviceWorker.ready; });
  const keys = await page.evaluate(async () => {
    const out: string[] = [];
    for (const n of await caches.keys()) for (const r of await (await caches.open(n)).keys()) out.push(new URL(r.url).pathname);
    return out;
  });
  const want = [
    ...fs.readdirSync(path.join(PUBLIC, 'fonts')).map((f) => '/fonts/' + f),
    ...fs.readdirSync(path.join(PUBLIC, 'thumbs')).map((f) => '/thumbs/' + f),
    '/index.html', '/manifest.webmanifest',
  ];
  for (const w of want) expect(keys, w).toContain(w);
  expect(keys.some((k) => /^\/assets\/index-.+\.js$/.test(k))).toBe(true);
});
