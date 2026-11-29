// T1.08 — gerar 1 slide no modo ZIP: ZIP com 1 MP4 H.264 de duração correta.
import { expect, test } from '@playwright/test';
import fs from 'node:fs';
import JSZip from 'jszip';
import { APP_URL } from './helpers/targets';
import { importFiles, openApp } from './helpers/app';
import { listaMusicas } from './helpers/ui';
import { botaoZip, gerarEEsperar, prepararExport } from './helpers/export';
import { readMp4 } from './helpers/mp4';

test('T1.08 gerar 1 slide sem pasta e baixar o ZIP', async ({ page }) => {
  await openApp(page, APP_URL);
  await importFiles(page, ['musica-slide-sem-letra.json'], false);
  await expect(listaMusicas(page)).toContainText('Hino do Rio Calmo (fictício)');

  // Slide 4: fundo de cor. A cena WebGL fica nos quadros de referência (T1.06); aqui ela deixaria o teste lento no CI.
  await prepararExport(page, { titulo: 'Hino do Rio Calmo (fictício)', slides: [3], res: '1280x720', fps: '24', hold: '6' });
  // Num PC lento, o app pergunta se continua: o teste confirma.
  await gerarEEsperar(page, 'zip');

  const [download] = await Promise.all([page.waitForEvent('download'), botaoZip(page).click()]);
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
