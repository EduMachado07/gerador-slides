// Etapa 3 — Desempenho: geração no Web Worker, Mediabunny, gravação em fluxo e reservas.
// T3.01, T3.02, T3.04, T3.05, T3.06, HTML inicial e geração sem internet.
import { expect, test, type Page } from '@playwright/test';
import fs from 'node:fs';
import JSZip from 'jszip';
import { APP_URL, TARGET } from './helpers/targets';
import { importFiles, openApp } from './helpers/app';
import { botaoCancelar, botaoGerar, botaoZip, criarVideoOpfs, gerarEEsperar, lerOpfs, listarOpfs, observarTextos, prepararExport, resultados, seletores, textoProgresso, textosVistos, usarPastasOpfs } from './helpers/export';
import { escolherPastaFundos, escolherSlidesProntos, listaMusicas } from './helpers/ui';
import { lerMp4 } from './helpers/mediabunny-node';

test.skip(TARGET === 'v51', 'A geração no worker e o Mediabunny são novos na Etapa 3.');

const MANHA = 'Canção da Manhã (fictícia)';
const JARDIM = 'Jardim de Inverno (fictício)';
const RIO = 'Hino do Rio Calmo (fictício)';
const ONDAS = 'Ondas da Tarde (fictícia)';

async function abrirCom(page: Page, fixture: string, titulo: string) {
  await openApp(page, APP_URL);
  await importFiles(page, [fixture], false);
  await expect(listaMusicas(page)).toContainText(titulo);
}

async function baixarZip(page: Page): Promise<Record<string, Buffer>> {
  const [download] = await Promise.all([page.waitForEvent('download'), botaoZip(page).click()]);
  const zip = await JSZip.loadAsync(fs.readFileSync((await download.path())!));
  const out: Record<string, Buffer> = {};
  for (const n of Object.keys(zip.files)) if (!zip.files[n].dir) out[n] = Buffer.from(await zip.files[n].async('uint8array'));
  return out;
}

test('T3.01 nenhuma tarefa da thread da interface passa de 200 ms durante a geração', async ({ page }) => {
  await abrirCom(page, 'musica-6-slides.json', MANHA);
  // Slide com cena WebGL2: o desenho mais pesado. Na v51, ele roda na thread da interface.
  // No CI (placa de vídeo por software), 1 quadro da cena leva mais de 1 s: o teste observa 8 s de geração e cancela.
  await prepararExport(page, { titulo: MANHA, slides: [0], res: '1280x720' });
  await observarTextos(page);
  await page.evaluate(() => {
    const w = window as any;
    w.__longas = [];
    new PerformanceObserver((l) => { for (const e of l.getEntries()) w.__longas.push(Math.round(e.duration)); }).observe({ type: 'longtask' });
  });
  await gerarEEsperar(page, 'percent', 120_000);
  await page.waitForTimeout(8000);
  await botaoCancelar(page).click();
  await expect(textoProgresso(page)).toContainText('Geração cancelada', { timeout: 30_000 });
  const longas: number[] = await page.evaluate(() => (window as any).__longas);
  console.log('long tasks (ms):', longas.join(', ') || 'nenhuma');
  expect(Math.max(0, ...longas)).toBeLessThanOrEqual(200);
  expect((await textosVistos(page)).some((t) => t.includes('em segundo plano'))).toBe(true);
});

test('T3.02 "Cancelar" para a geração em menos de 300 ms e os vídeos prontos ficam', async ({ page }) => {
  await abrirCom(page, 'musica-imagem-base64.json', JARDIM);
  await prepararExport(page, { titulo: JARDIM, slides: [0, 1], hold: '30' });
  await botaoGerar(page).click();
  // Espera o 1º vídeo ficar pronto e o 2º começar.
  await expect(resultados(page)).toHaveCount(1, { timeout: 120_000 });
  await expect(textoProgresso(page)).toContainText('Renderizando 2 de 2');
  await page.waitForTimeout(500);
  const ms = await page.evaluate((sel) => new Promise<number>((resolve) => {
    const txt = document.querySelector(sel.progresso)!;
    const t0 = performance.now();
    const obs = new MutationObserver(() => {
      if (txt.textContent!.startsWith('Geração cancelada')) { obs.disconnect(); resolve(performance.now() - t0); }
    });
    obs.observe(txt, { childList: true, characterData: true, subtree: true });
    (document.querySelector(sel.cancelar) as HTMLButtonElement).click();
  }), seletores(page));
  console.log('cancelamento:', Math.round(ms), 'ms');
  expect(ms).toBeLessThan(300);
  await expect(textoProgresso(page)).toContainText('1 vídeo(s) pronto(s)');
  await expect(resultados(page)).toHaveCount(1);
  await expect(botaoGerar(page)).toBeEnabled();
});

test('T3.04 o MP4 lido pelo Mediabunny: H.264, duração, quadros e quadros-chave a cada 2 s', async ({ page }) => {
  await abrirCom(page, 'musica-slide-sem-letra.json', RIO);
  await prepararExport(page, { titulo: RIO, slides: [3] });
  await gerarEEsperar(page, 'zip');
  const files = await baixarZip(page);
  const names = Object.keys(files);
  expect(names).toHaveLength(1);
  const info = await lerMp4(files[names[0]]);
  expect(info).toMatchObject({ codec: 'avc', frames: 6 * 24, keyFrames: 3, width: 1280, height: 720 });
  expect(info.durationSec).toBeCloseTo(6, 1);
});

test('T3.04 gravação em fluxo na pasta "Slides prontos", com vídeo da pasta como fundo', async ({ page }) => {
  await usarPastasOpfs(page);
  await openApp(page, APP_URL);
  await criarVideoOpfs(page, 'Fundos de teste/Fundos/ondas-tarde.mp4', 3);
  await escolherPastaFundos(page, 1);
  await importFiles(page, ['musica-video-pasta.json'], false);
  await expect(listaMusicas(page)).toContainText(ONDAS);

  await escolherSlidesProntos(page);
  await prepararExport(page, { titulo: ONDAS, slides: [0] });
  await observarTextos(page);
  await gerarEEsperar(page, 'pasta');

  const pastas = await listarOpfs(page, 'Slides prontos');
  expect(pastas).toHaveLength(1);
  const arquivos = (await listarOpfs(page, 'Slides prontos/' + pastas[0])).filter((n) => !n.endsWith('.crswap'));
  expect(arquivos).toHaveLength(1);
  expect(arquivos[0]).toMatch(/^01_.+\.mp4$/);
  const mp4 = await lerOpfs(page, `Slides prontos/${pastas[0]}/${arquivos[0]}`);
  // Fast Start: o `moov` vem antes do `mdat`, como no MP4 da v51 (mp4-muxer com fastStart 'in-memory').
  expect(mp4.indexOf('moov')).toBeLessThan(mp4.indexOf('mdat'));
  const info = await lerMp4(mp4);
  expect(info).toMatchObject({ codec: 'avc', frames: 6 * 24, width: 1280, height: 720 });
  // O tamanho mostrado na lista é o tamanho do arquivo gravado.
  const n = mp4.length;
  const tamanho = n >= 1048576 ? (n / 1048576).toFixed(1).replace('.', ',') + ' MB' : Math.max(1, Math.round(n / 1024)) + ' KB';
  expect(await resultados(page).first().textContent()).toContain(tamanho);
  expect((await textosVistos(page)).some((t) => t.includes('em segundo plano'))).toBe(true);
});

test('T3.04 cancelar durante a gravação na pasta não deixa arquivo pela metade', async ({ page }) => {
  await usarPastasOpfs(page);
  await abrirCom(page, 'musica-imagem-base64.json', JARDIM);
  await escolherSlidesProntos(page);
  await prepararExport(page, { titulo: JARDIM, slides: [0], hold: '30' });
  await botaoGerar(page).click();
  await expect(textoProgresso(page)).toContainText(/— [1-9]\d?%/, { timeout: 60_000 });
  await botaoCancelar(page).click();
  await expect(textoProgresso(page)).toContainText('Geração cancelada');
  // O worker fecha o arquivo logo depois do cancelamento; o arquivo novo (vazio) sai em seguida.
  await expect.poll(async () => {
    const out: string[] = [];
    for (const p of await listarOpfs(page, 'Slides prontos')) {
      out.push(...(await listarOpfs(page, 'Slides prontos/' + p)).filter((n) => !n.endsWith('.crswap')));
    }
    return out;
  }, { timeout: 10_000 }).toEqual([]);
});

test('T3.05 sem WebCodecs: mensagem do Chrome/Edge e nenhum download do ffmpeg.wasm', async ({ page }) => {
  await page.addInitScript(() => { delete (window as any).VideoEncoder; delete (window as any).VideoFrame; });
  const externos: string[] = [];
  page.on('request', (r) => { if (!r.url().startsWith(APP_URL) && !r.url().startsWith('data:') && !r.url().startsWith('blob:')) externos.push(r.url()); });
  await abrirCom(page, 'musica-slide-sem-letra.json', RIO);
  await prepararExport(page, { titulo: RIO, slides: [3] });
  await observarTextos(page);
  await botaoGerar(page).click();
  await expect.poll(async () => (await textosVistos(page)).join('\n')).toContain('Use o Chrome ou o Edge atualizado');
  await expect(botaoGerar(page)).toBeEnabled();
  await page.waitForTimeout(1500);
  expect(externos.filter((u) => /ffmpeg|unpkg/.test(u))).toEqual([]);
  await expect(resultados(page)).toHaveCount(0);
});

test('T3.06 sem OffscreenCanvas: a geração usa a thread principal e termina', async ({ page }) => {
  await page.addInitScript(() => { delete (window as any).OffscreenCanvas; });
  await abrirCom(page, 'musica-slide-sem-letra.json', RIO);
  await prepararExport(page, { titulo: RIO, slides: [3] });
  await observarTextos(page);
  await gerarEEsperar(page, 'zip');
  expect((await textosVistos(page)).some((t) => t.includes('thread principal'))).toBe(true);
  const files = await baixarZip(page);
  const info = await lerMp4(Object.values(files)[0]);
  expect(info).toMatchObject({ codec: 'avc', frames: 6 * 24 });
});

test('Etapa 3: o HTML inicial tem menos de 700 KB', async ({ request }) => {
  const res = await request.get(APP_URL);
  expect(res.ok()).toBe(true);
  const kb = (await res.body()).length / 1024;
  console.log('HTML inicial:', Math.round(kb), 'KB');
  expect(kb).toBeLessThan(700);
});

test('Etapa 3: sem internet, o worker gera o vídeo com as fontes do cache', async ({ page, context }) => {
  await openApp(page, APP_URL);
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
    if (!navigator.serviceWorker.controller) await new Promise((r) => navigator.serviceWorker.addEventListener('controllerchange', r, { once: true }));
  });
  await context.setOffline(true);
  await page.reload();
  await openApp(page, APP_URL);
  await importFiles(page, ['musica-slide-sem-letra.json'], false);
  await prepararExport(page, { titulo: RIO, slides: [3] });
  await gerarEEsperar(page, 'lista');
  await expect(resultados(page).locator('video')).toHaveCount(1);
  await context.setOffline(false);
});
