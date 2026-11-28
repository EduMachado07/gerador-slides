// T1.10 — abrir offline depois da primeira visita: o app abre com fontes e cenas.
import { expect, test } from '@playwright/test';
import { APP_URL } from './helpers/targets';
import { openApp } from './helpers/app';

const FONTS = ['Anton', 'Bebas Neue', 'Great Vibes', 'Alex Brush', 'Montserrat', 'Cinzel'];

test('T1.10 abrir offline depois da primeira visita', async ({ page, context }) => {
  await openApp(page, APP_URL);
  await page.evaluate(async () => { await navigator.serviceWorker.ready; });
  // Segunda visita: o service worker passa a controlar a página e guarda o resto no cache.
  await page.reload();
  await page.waitForFunction(() => !!navigator.serviceWorker.controller);
  await page.waitForTimeout(1500);

  await context.setOffline(true);
  await page.reload();
  await openApp(page, APP_URL);
  const fonts = await page.evaluate(async (names) => {
    const out: Record<string, boolean> = {};
    for (const n of names) {
      try { await document.fonts.load(`400 40px "${n}"`); } catch {}
      out[n] = document.fonts.check(`400 40px "${n}"`) && [...document.fonts].some((f) => f.family.replace(/"/g, '') === n && f.status === 'loaded');
    }
    return out;
  }, FONTS);
  for (const n of FONTS) expect(fonts[n], n).toBe(true);

  // Miniaturas das cenas: abre o seletor de fundo de uma música nova.
  await page.locator('#btnNewSong').click();
  const thumbs = page.locator('#songBgControl img');
  if (await thumbs.count()) {
    const ok = await thumbs.evaluateAll((imgs) => Promise.all((imgs as HTMLImageElement[]).map((im) => im.decode().then(() => im.naturalWidth > 0, () => false))));
    expect(ok.every(Boolean)).toBe(true);
  }
  await context.setOffline(false);
});
