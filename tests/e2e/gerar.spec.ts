// T1.08 — gerar 1 slide no modo ZIP: ZIP com 1 MP4 H.264 de duração correta.
import { expect, test } from '@playwright/test';
import fs from 'node:fs';
import JSZip from 'jszip';
import { APP_URL } from './helpers/targets';
import { importFiles, openApp } from './helpers/app';
import { readMp4 } from './helpers/mp4';

test('T1.08 gerar 1 slide sem pasta e baixar o ZIP', async ({ page }) => {
  await openApp(page, APP_URL);
  await importFiles(page, ['musica-slide-sem-letra.json'], false);
  await expect(page.locator('#songsList')).toContainText('Hino do Rio Calmo (fictício)');

  await page.locator('nav.tabs button[data-view="export"]').click();
  await page.locator('#exportSourcePick').selectOption({ label: 'Hino do Rio Calmo (fictício)' });
  await page.locator('#btnLoadProgram').click();
  await page.locator('#exportRes').selectOption('1280x720');
  await page.locator('#exportFps').selectOption('24');
  await page.locator('#exportHold').fill('6');
  await page.locator('#exportHold').dispatchEvent('change');
  await page.locator('#exportBlankFirst').uncheck();
  await page.locator('#exportCueList [data-sel="none"]').click();
  // Slide 4: fundo de cor. A cena WebGL fica nos quadros de referência (T1.06); aqui ela deixaria o teste lento no CI.
  await page.locator('#exportCueList .cueItem[data-idx="3"] input.cueSel').check();

  await page.locator('#btnGenerate').click();
  // Num PC lento, a v51 pergunta se continua: o teste confirma.
  const confirmOk = page.locator('#confirmModal.show #confirmOk');
  const done = page.locator('#btnDownloadZip:not([disabled])');
  await expect(async () => {
    if (await confirmOk.isVisible()) await confirmOk.click();
    await expect(done).toBeVisible({ timeout: 1000 });
  }).toPass({ timeout: 150_000, intervals: [1000] });

  const [download] = await Promise.all([page.waitForEvent('download'), page.locator('#btnDownloadZip').click()]);
  expect(download.suggestedFilename()).toMatch(/\.zip$/);
  const zip = await JSZip.loadAsync(fs.readFileSync((await download.path())!));
  const names = Object.keys(zip.files).filter((n) => !zip.files[n].dir);
  expect(names).toHaveLength(1);
  expect(names[0]).toMatch(/^04_.+\.mp4$/);
  const info = readMp4(Buffer.from(await zip.files[names[0]].async('uint8array')));
  expect(info.codec).toBe('avc1');
  expect([info.width, info.height]).toEqual([1280, 720]);
  expect(info.frames).toBe(6 * 24);
  expect(info.durationSec).toBeCloseTo(6, 1);
});
