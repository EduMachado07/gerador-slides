// Etapa 5, função 9.1 — benchmark do corte: um vídeo de 5 minutos em 1080p.
// Só roda com BENCH=1. Meta (seção 9.1 do 02): 3 minutos ou menos no notebook de voluntário da Etapa 0 (D-029).
//   BENCH=1 npx playwright test benchmark-corte
// Variáveis: BENCH_CUT_PART (segundos de cada parte, padrão 30), BENCH_CUT_SEG (duração do vídeo, padrão 300).
import { expect, test } from '@playwright/test';
import { APP_URL, TARGET } from './helpers/targets';
import { listarOpfs, usarPastasOpfs } from './helpers/export';
import { criarVideoNumerado } from './helpers/video-numerado';

test.skip(!process.env.BENCH || TARGET === 'v51', 'Benchmark do corte: rode com BENCH=1 no app novo.');
test.setTimeout(1_800_000);

const SEG = Number(process.env.BENCH_CUT_SEG || 300);
const PART = Number(process.env.BENCH_CUT_PART || 30);

test(`corte de ${SEG} s em 1080p, partes de ${PART} s`, async ({ page }) => {
  await usarPastasOpfs(page);
  await page.goto(APP_URL);
  // Quadro-chave a cada 4 s: parte dos cortes copia os pacotes e parte recodifica.
  await criarVideoNumerado(page, 'Teste/bench.mp4', { seg: SEG, fps: 30, keyFrameSec: 4, width: 1920, height: 1080 });
  await page.getByRole('navigation', { name: 'Menu principal' }).getByRole('button', { name: 'Cortar vídeo' }).click();
  // O arquivo vai direto do OPFS para a área de arrastar (sem passar pelo Node: o vídeo tem dezenas de MB).
  await page.evaluate(async () => {
    const root = await navigator.storage.getDirectory();
    const file = await (await (await root.getDirectoryHandle('Teste')).getFileHandle('bench.mp4')).getFile();
    const dt = new DataTransfer();
    dt.items.add(file);
    document.querySelector('label:has(input[aria-label="Escolher vídeo"])')!.dispatchEvent(new DragEvent('drop', { dataTransfer: dt, bubbles: true, cancelable: true }));
  });
  await expect(page.getByText(/^Duração:/)).toBeVisible({ timeout: 60_000 });
  await page.getByLabel('Segundos de cada parte').fill(String(PART));
  await page.getByRole('button', { name: 'Escolher pasta' }).click();
  const n = Math.ceil(SEG / PART);
  const t0 = Date.now();
  await page.getByRole('button', { name: `Cortar em ${n} partes` }).click();
  await expect(page.getByRole('main').getByRole('status').filter({ hasText: `${n} partes prontas` })).toBeVisible({ timeout: 1_700_000 });
  const s = (Date.now() - t0) / 1000;
  console.log(`[corte] ${SEG} s em 1080p, ${n} partes: ${s.toFixed(1)} s`);
  expect((await listarOpfs(page, 'Slides prontos/bench')).filter((f) => f.endsWith('.mp4'))).toHaveLength(n);
  expect.soft(s, 'meta da seção 9.1: 3 minutos ou menos').toBeLessThanOrEqual(180);
});
