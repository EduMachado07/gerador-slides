// T1.06 — drawFrame em 0 s, 2 s e 8 s de cada fixture: diferença de 0,5% dos pixels ou menos.
// T3.07 — os mesmos quadros, desenhados no Web Worker (OffscreenCanvas), contra a v51.
// A v51 e o código novo desenham no mesmo navegador ("ao vivo", D-030); as imagens não ficam no repositório.
import { expect, test, type Page } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';
import pixelmatch from 'pixelmatch';
import { PNG } from 'pngjs';
import { REF_NEW_URL, REF_V51_URL, TARGET } from './helpers/targets';
import { FIXTURES } from './helpers/app';

const W = 960, H = 600;
const TIMES = [0, 2000, 8000];
const MAX_DIFF = 0.005;
const MAIN = ['musica-6-slides.json', 'musica-slide-sem-letra.json', 'musica-imagem-base64.json'];
const RENDER_SRC = fs.readFileSync(path.join(import.meta.dirname, 'reference', 'render-ref.js'), 'utf8')
  .replace('export async function renderRef', 'window.__renderRef = async function renderRef');

async function openRef(page: Page, url: string) {
  await page.goto(url);
  await page.waitForFunction(() => !!(window as any).__refHook, null, { timeout: 30_000 });
  await page.addScriptTag({ content: RENDER_SRC });
}
async function render(page: Page, song: any, idx: number, t: number, worker = false): Promise<PNG> {
  const url = await page.evaluate(([s, i, tt, w, h, wk]) => (wk
    ? (window as any).__renderRefWorker(s, i, tt, w, h)
    : (window as any).__renderRef((window as any).__refHook, s, i, tt, w, h)), [song, idx, t, W, H, worker] as const);
  return PNG.sync.read(Buffer.from(url.split(',')[1], 'base64'));
}

const MODES = [{ id: 'T1.06', worker: false }, { id: 'T3.07', worker: true }];
for (const mode of MODES) for (const f of MAIN) {
  test(`${mode.id} quadros de referência${mode.worker ? ' no worker' : ''}: ${f}`, async ({ browser }, info) => {
    test.skip(mode.worker && TARGET === 'v51', 'A v51 não tem worker.');
    const song = JSON.parse(fs.readFileSync(path.join(FIXTURES, f), 'utf8')).musica;
    const ctxA = await browser.newContext(), ctxB = await browser.newContext();
    const a = await ctxA.newPage(), b = await ctxB.newPage();
    await openRef(a, REF_V51_URL);
    await openRef(b, REF_NEW_URL);
    const results: string[] = [];
    for (let i = 0; i < song.slides.length; i++) {
      for (const t of TIMES) {
        const ref = await render(a, song, i, t);
        const got = await render(b, song, i, t, mode.worker);
        const diff = new PNG({ width: W, height: H });
        const n = pixelmatch(ref.data, got.data, diff.data, W, H, { threshold: 0.1 });
        const frac = n / (W * H);
        const label = `slide${i + 1}-${t}ms`;
        results.push(`${label}: ${(frac * 100).toFixed(3)}%`);
        if (frac > MAX_DIFF) {
          for (const [k, png] of [['v51', ref], ['novo', got], ['diff', diff]] as const) {
            await info.attach(`${label}-${k}.png`, { body: PNG.sync.write(png), contentType: 'image/png' });
          }
        }
        expect.soft(frac, label).toBeLessThanOrEqual(MAX_DIFF);
      }
    }
    await info.attach('diferencas.txt', { body: results.join('\n'), contentType: 'text/plain' });
    console.log(f + '\n  ' + results.join('\n  '));
    await ctxA.close(); await ctxB.close();
  });
}

test('T1.06 o desenho não é vazio nem igual entre tempos', async ({ page }) => {
  const song = JSON.parse(fs.readFileSync(path.join(FIXTURES, 'musica-6-slides.json'), 'utf8')).musica;
  await openRef(page, REF_NEW_URL);
  const p0 = await render(page, song, 0, 0), p8 = await render(page, song, 0, 8000);
  const n = pixelmatch(p0.data, p8.data, null, W, H, { threshold: 0.1 });
  expect(n / (W * H)).toBeGreaterThan(0.05);
  let lit = 0;
  for (let k = 0; k < p8.data.length; k += 4) if (p8.data[k] + p8.data[k + 1] + p8.data[k + 2] > 60) lit++;
  expect(lit / (W * H)).toBeGreaterThan(0.2);
});
