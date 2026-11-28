// Paridade visual das telas (apoio ao checklist 5.4): a v51 e o app novo, lado a lado, no mesmo navegador.
import { expect, test, type Browser } from '@playwright/test';
import pixelmatch from 'pixelmatch';
import { PNG } from 'pngjs';
import { APP_URL, REF_V51_URL } from './helpers/targets';
import { openApp } from './helpers/app';

const VIEWS = ['songs', 'export', 'help', 'editor'];
const MAX_DIFF = 0.005;

async function shot(browser: Browser, url: string, view: string): Promise<PNG> {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 }, serviceWorkers: 'block' });
  const page = await ctx.newPage();
  await openApp(page, url);
  if (view === 'editor') await page.locator('#btnNewSong').click();
  else if (view !== 'songs') await page.locator(`nav.tabs button[data-view="${view}"]`).click();
  await page.evaluate(async () => { await document.fonts.ready; });
  await page.waitForFunction(() => [...document.images].every((im) => im.complete));
  // A data de criação e os ids mudam a cada abertura; o texto da tela não depende deles.
  await page.addStyleTag({ content: '*{animation:none!important;transition:none!important;caret-color:transparent!important}' });
  // Etapa 2: o bloco da pasta do grupo é novo (não existe na v51). O resto da tela continua igual.
  await page.addStyleTag({ content: '#grupoBox{display:none!important}' });
  await page.waitForTimeout(300);
  const png = PNG.sync.read(await page.screenshot({ fullPage: false }));
  await ctx.close();
  return png;
}

for (const view of VIEWS) {
  test(`tela "${view}" igual à v51`, async ({ browser }, info) => {
    const a = await shot(browser, REF_V51_URL, view);
    const b = await shot(browser, APP_URL, view);
    expect([b.width, b.height]).toEqual([a.width, a.height]);
    const diff = new PNG({ width: a.width, height: a.height });
    const n = pixelmatch(a.data, b.data, diff.data, a.width, a.height, { threshold: 0.1 });
    const frac = n / (a.width * a.height);
    if (frac > MAX_DIFF) {
      for (const [k, png] of [['v51', a], ['novo', b], ['diff', diff]] as const) await info.attach(`${view}-${k}.png`, { body: PNG.sync.write(png), contentType: 'image/png' });
    }
    console.log(`${view}: ${(frac * 100).toFixed(3)}%`);
    expect(frac).toBeLessThanOrEqual(MAX_DIFF);
  });
}
