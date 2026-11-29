// Testes de ponta a ponta da função 9.1 da Etapa 5: cortar um MP4 externo (Canva) em partes (D-063).
// T5.01 partes iguais · T5.02 partes por tempos · T5.03 primeiro e último quadro de cada parte iguais aos do original.
import fs from 'node:fs';
import JSZip from 'jszip';
import { expect, test, type Page } from '@playwright/test';
import { APP_URL, TARGET } from './helpers/targets';
import { lerOpfs, listarOpfs, usarPastasOpfs } from './helpers/export';
import { lerMp4 } from './helpers/mediabunny-node';
import { criarVideoNumerado, lerQuadrosNumerados } from './helpers/video-numerado';

test.skip(TARGET === 'v51', 'O corte de vídeo não existe na v51.');

const FPS = 24;
const SEG = 12;
const ORIGEM = 'Teste/numerado.mp4';
const PASTA = 'Slides prontos/numerado';

/** Abre a tela "Cortar vídeo" e carrega o vídeo numerado (12 s, 24 quadros/s, quadro-chave a cada 2 s). */
async function abrirCorte(page: Page): Promise<void> {
  await page.goto(APP_URL);
  await expect(page.getByRole('heading', { level: 1, name: 'Músicas' })).toBeVisible();
  await criarVideoNumerado(page, ORIGEM, { seg: SEG, fps: FPS, keyFrameSec: 2 });
  const buffer = await lerOpfs(page, ORIGEM);
  await page.getByRole('navigation', { name: 'Menu principal' }).getByRole('button', { name: 'Cortar vídeo' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Cortar vídeo' })).toBeVisible();
  await page.getByLabel('Escolher vídeo').setInputFiles({ name: 'numerado.mp4', mimeType: 'video/mp4', buffer });
  await expect(page.getByText('Duração: 0:12')).toBeVisible();
  await expect(page.getByText('Resolução: 320×180')).toBeVisible();
}

async function cortarNaPasta(page: Page, n: number): Promise<string[]> {
  await page.getByRole('button', { name: 'Escolher pasta' }).click();
  await expect(page.getByText('Slides prontos').first()).toBeVisible();
  await page.getByRole('button', { name: `Cortar em ${n} partes` }).click();
  await expect(page.getByRole('main').getByRole('status').filter({ hasText: `${n} partes prontas` })).toBeVisible({ timeout: 120_000 });
  return (await listarOpfs(page, PASTA)).filter((f) => f.endsWith('.mp4'));
}

/** Confere cada parte: H.264, número de quadros e a sequência exata dos quadros do original. */
async function conferirPartes(page: Page, arquivos: string[], inicios: number[]): Promise<void> {
  const fins = [...inicios.slice(1), SEG * FPS];
  for (let i = 0; i < arquivos.length; i++) {
    const info = await lerMp4(await lerOpfs(page, `${PASTA}/${arquivos[i]}`));
    const n = fins[i] - inicios[i];
    expect(info.codec, arquivos[i]).toBe('avc');
    expect(info.frames, arquivos[i]).toBe(n);
    expect(Math.abs(info.durationSec - n / FPS), arquivos[i]).toBeLessThanOrEqual(1 / FPS + 1e-3);
    const q = await lerQuadrosNumerados(page, `${PASTA}/${arquivos[i]}`);
    expect(q.primeiroTempo, arquivos[i]).toBeCloseTo(0, 3);
    // T5.03: o primeiro e o último quadro da parte são os quadros do original no tempo do corte; nenhum quadro falta.
    expect(q.numeros[0], arquivos[i] + ' primeiro quadro').toBe(inicios[i]);
    expect(q.numeros[q.numeros.length - 1], arquivos[i] + ' último quadro').toBe(fins[i] - 1);
    expect(q.numeros, arquivos[i]).toEqual(Array.from({ length: n }, (_, k) => inicios[i] + k));
  }
}

test('o vídeo numerado de teste tem 1 número por quadro', async ({ page }) => {
  await page.goto(APP_URL);
  await criarVideoNumerado(page, ORIGEM, { seg: SEG, fps: FPS, keyFrameSec: 2 });
  const q = await lerQuadrosNumerados(page, ORIGEM);
  expect(q.numeros).toEqual(Array.from({ length: SEG * FPS }, (_, k) => k));
});

test('T5.01 cortar em partes iguais: número e duração das partes corretos', async ({ page }) => {
  await usarPastasOpfs(page);
  await abrirCorte(page);
  await page.getByLabel('Segundos de cada parte').fill('5');
  // 12 s em partes de 5 s: 0–5, 5–10 e 10–12.
  await expect(page.getByRole('list', { name: 'Partes' }).getByRole('listitem')).toHaveCount(3);
  await expect(page.getByRole('img', { name: /Primeiro quadro da parte/ })).toHaveCount(3);
  const arquivos = await cortarNaPasta(page, 3);
  expect(arquivos).toEqual(['01_PARTE_01.mp4', '02_PARTE_02.mp4', '03_PARTE_03.mp4']);
  await conferirPartes(page, arquivos, [0, 5 * FPS, 10 * FPS]);
});

test('T5.02 e T5.03 cortar por tempos: cada parte começa no quadro pedido, com cópia e com recodificação', async ({ page }) => {
  await usarPastasOpfs(page);
  await abrirCorte(page);
  await page.getByRole('radio', { name: 'Por tempos' }).check({ force: true });
  // 2 s e 8 s são quadros-chave (cópia sem recodificar); 5,5 s e 9 s + 1 quadro não são (recodificação).
  await page.getByLabel('Tempos de corte').fill('0:02\n0:05,5\n8\n0:09,04');
  await expect(page.getByRole('list', { name: 'Partes' }).getByRole('listitem')).toHaveCount(5);
  const arquivos = await cortarNaPasta(page, 5);
  expect(arquivos).toHaveLength(5);
  await conferirPartes(page, arquivos, [0, 2 * FPS, 5.5 * FPS, 8 * FPS, 9 * FPS + 1]);
});

test('tempo inválido: a tela mostra o erro e não corta', async ({ page }) => {
  await abrirCorte(page);
  await page.getByRole('radio', { name: 'Por tempos' }).check({ force: true });
  await page.getByLabel('Tempos de corte').fill('0:05\nabc\n0:20');
  await expect(page.getByText('Tempo que não entendi: abc')).toBeVisible();
  await page.getByLabel('Tempos de corte').fill('0:05\n0:20');
  await expect(page.getByText(/O tempo 0:20 fica no fim ou depois do fim do vídeo/)).toBeVisible();
  await expect(page.getByRole('button', { name: /^Cortar em/ })).toBeDisabled();
});

test('sem pasta: as partes vêm num ZIP', async ({ page }) => {
  await abrirCorte(page);
  await page.getByLabel('Segundos de cada parte').fill('6');
  await page.getByRole('button', { name: 'Cortar em 2 partes' }).click();
  await expect(page.getByRole('main').getByRole('status').filter({ hasText: '2 partes prontas' })).toBeVisible({ timeout: 120_000 });
  const [download] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Baixar ZIP' }).click()]);
  expect(download.suggestedFilename()).toBe('numerado.zip');
  const zip = await JSZip.loadAsync(fs.readFileSync((await download.path())!));
  const nomes = Object.keys(zip.files).filter((n) => !zip.files[n].dir).sort();
  expect(nomes).toEqual(['01_PARTE_01.mp4', '02_PARTE_02.mp4']);
  const info = await lerMp4(Buffer.from(await zip.files[nomes[1]].async('uint8array')));
  expect(info.frames).toBe(6 * FPS);
});

test('arquivo sem suporte: a tela mostra o erro', async ({ page }) => {
  await page.goto(APP_URL);
  await page.getByRole('navigation', { name: 'Menu principal' }).getByRole('button', { name: 'Cortar vídeo' }).click();
  await page.getByLabel('Escolher vídeo').setInputFiles({ name: 'falso.mp4', mimeType: 'video/mp4', buffer: Buffer.from('isto não é um vídeo') });
  await expect(page.getByRole('alert').filter({ hasText: 'Não consegui abrir este vídeo' })).toBeVisible();
  await expect(page.getByRole('button', { name: /^Cortar em/ })).toHaveCount(0);
});
