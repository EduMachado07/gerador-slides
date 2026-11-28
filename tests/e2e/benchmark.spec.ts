// T3.03 — benchmark: tempo por quadro com cena animada e com vídeo da pasta.
// Só roda com BENCH=1. Para comparar com a linha de base no mesmo PC (D-029):
//   BENCH=1 E2E_TARGET=v51 npx playwright test benchmark   → tempos da v51
//   BENCH=1 npx playwright test benchmark                  → tempos do app novo
// Metas (seção 7.2 do 02): cena ≤ linha de base; vídeo da pasta ≤ 50% da linha de base.
import { expect, test, type Page } from '@playwright/test';
import { APP_URL, TARGET } from './helpers/targets';
import { importFiles, openApp } from './helpers/app';
import { criarVideoOpfs, gerarEEsperar, prepararExport, usarPastasOpfs } from './helpers/export';

test.skip(!process.env.BENCH, 'Benchmark: rode com BENCH=1.');
test.setTimeout(900_000);

const RES = process.env.BENCH_RES || '1920x1200';
const HOLD = process.env.BENCH_HOLD || '8';
const FPS = 24;

async function medir(page: Page, titulo: string): Promise<number> {
  await prepararExport(page, { titulo, slides: [0], res: RES, hold: HOLD });
  const t0 = Date.now();
  await gerarEEsperar(page, '#btnDownloadZip:not([disabled])', 880_000);
  return (Date.now() - t0) / (Number(HOLD) * FPS);
}

test(`T3.03 tempo por quadro com cena animada (${TARGET})`, async ({ page }) => {
  await openApp(page, APP_URL);
  await importFiles(page, ['musica-6-slides.json'], false);
  const ms = await medir(page, 'Canção da Manhã (fictícia)');
  console.log(`[${TARGET}] cena, ${RES}: ${ms.toFixed(1)} ms/quadro`);
  expect(ms).toBeGreaterThan(0);
});

test(`T3.03 tempo por quadro com vídeo da pasta (${TARGET})`, async ({ page }) => {
  await usarPastasOpfs(page);
  await openApp(page, APP_URL);
  await criarVideoOpfs(page, 'Fundos de teste/Fundos/ondas-tarde.mp4', 10);
  await page.locator('#btnFundosPick').click();
  await expect(page.locator('#fundosStatus')).toContainText('1', { timeout: 20_000 });
  await importFiles(page, ['musica-video-pasta.json'], false);
  const ms = await medir(page, 'Ondas da Tarde (fictícia)');
  console.log(`[${TARGET}] vídeo da pasta, ${RES}: ${ms.toFixed(1)} ms/quadro`);
  expect(ms).toBeGreaterThan(0);
});
