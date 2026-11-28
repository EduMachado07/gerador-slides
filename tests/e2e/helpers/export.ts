/** Passos comuns da aba Exportar nos testes da Etapa 3. */
import { expect, type Page } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';

export interface ExportOpts {
  titulo: string;
  slides: number[];            // índices dos slides marcados (data-idx)
  res?: string;
  fps?: string;
  hold?: string;
}

/** Abre a aba Exportar, carrega a música, ajusta a resolução e marca só os slides pedidos. */
export async function prepararExport(page: Page, o: ExportOpts): Promise<void> {
  await page.locator('nav.tabs button[data-view="export"]').click();
  await page.locator('#exportSourcePick').selectOption({ label: o.titulo });
  await page.locator('#btnLoadProgram').click();
  await page.locator('#exportRes').selectOption(o.res || '1280x720');
  await page.locator('#exportFps').selectOption(o.fps || '24');
  await page.locator('#exportHold').fill(o.hold || '6');
  await page.locator('#exportHold').dispatchEvent('change');
  await page.locator('#exportBlankFirst').uncheck();
  await page.locator('#exportCueList [data-sel="none"]').click();
  for (const i of o.slides) await page.locator(`#exportCueList .cueItem[data-idx="${i}"] input.cueSel`).check();
}

/** Guarda cada texto do progresso e cada aviso em `window.__textos` (o texto do progresso muda a cada quadro). */
export async function observarTextos(page: Page): Promise<void> {
  await page.evaluate(() => {
    const w = window as any;
    w.__textos = [];
    const grava = (el: Element | null) => { if (el && el.textContent) w.__textos.push(el.textContent); };
    for (const id of ['exportProgressText', 'toast']) {
      const el = document.getElementById(id);
      if (el) new MutationObserver(() => grava(el)).observe(el, { childList: true, characterData: true, subtree: true });
    }
  });
}
export async function textosVistos(page: Page): Promise<string[]> {
  return page.evaluate(() => (window as any).__textos || []);
}

/** Clica em Gerar e espera `pronto` ficar visível. Confirma o aviso de PC lento, quando ele aparece. */
export async function gerarEEsperar(page: Page, pronto: string, timeout = 150_000): Promise<void> {
  await page.locator('#btnGenerate').click();
  const confirmOk = page.locator('#confirmModal.show #confirmOk');
  const done = page.locator(pronto);
  await expect(async () => {
    if (await confirmOk.isVisible()) await confirmOk.click();
    await expect(done).toBeVisible({ timeout: 1000 });
  }).toPass({ timeout, intervals: [500] });
}

/**
 * Pastas do OPFS no lugar do seletor de pasta do Windows (o seletor não abre no teste).
 * - id `fundosvideo` (pasta dos fundos em vídeo): `Fundos de teste/`.
 * - qualquer outro id (pasta "Slides prontos"): `Slides prontos/`.
 */
export async function usarPastasOpfs(page: Page): Promise<void> {
  await page.addInitScript(() => {
    (window as any).showDirectoryPicker = async (o: any) => {
      const root = await navigator.storage.getDirectory();
      return root.getDirectoryHandle(o && o.id === 'fundosvideo' ? 'Fundos de teste' : 'Slides prontos', { create: true });
    };
  });
}

/** Lê um arquivo do OPFS (caminho com `/`). */
export async function lerOpfs(page: Page, caminho: string): Promise<Buffer> {
  const arr = await page.evaluate(async (p) => {
    let dir: any = await navigator.storage.getDirectory();
    const parts = p.split('/');
    for (const d of parts.slice(0, -1)) dir = await dir.getDirectoryHandle(d);
    const f = await (await dir.getFileHandle(parts[parts.length - 1])).getFile();
    return Array.from(new Uint8Array(await f.arrayBuffer()));
  }, caminho);
  return Buffer.from(arr);
}

/** Lista os arquivos de uma pasta do OPFS. */
export async function listarOpfs(page: Page, caminho: string): Promise<string[]> {
  return page.evaluate(async (p) => {
    let dir: any = await navigator.storage.getDirectory();
    for (const d of p.split('/')) dir = await dir.getDirectoryHandle(d);
    const out: string[] = [];
    for await (const [n] of dir.entries()) out.push(n);
    return out.sort();
  }, caminho);
}

const MEDIABUNNY = path.resolve(import.meta.dirname, '..', '..', '..', 'node_modules', 'mediabunny', 'dist', 'bundles', 'mediabunny.min.mjs');

/**
 * Cria um MP4 H.264 de teste no OPFS, com o Mediabunny dentro da página (o vídeo muda de cor a cada quadro).
 * Uso: fundo "vídeo da pasta". O arquivo é gerado no teste: o repositório não guarda vídeo.
 */
export async function criarVideoOpfs(page: Page, caminho: string, seg = 3): Promise<void> {
  const src = fs.readFileSync(MEDIABUNNY, 'utf8');
  await page.evaluate(async ([code, p, s]) => {
    const url = URL.createObjectURL(new Blob([code as string], { type: 'text/javascript' }));
    const M: any = await import(url);
    const cv = new OffscreenCanvas(320, 180);
    const g = cv.getContext('2d')!;
    const out = new M.Output({ format: new M.Mp4OutputFormat(), target: new M.BufferTarget() });
    const src2 = new M.CanvasSource(cv, { codec: 'avc', bitrate: 1e6 });
    out.addVideoTrack(src2, { frameRate: 24 });
    await out.start();
    const n = (s as number) * 24;
    for (let k = 0; k < n; k++) {
      g.fillStyle = `hsl(${Math.round(k / n * 300)}, 90%, 55%)`;
      g.fillRect(0, 0, 320, 180);
      await src2.add(k / 24, 1 / 24);
    }
    await out.finalize();
    let dir: any = await navigator.storage.getDirectory();
    const parts = (p as string).split('/');
    for (const d of parts.slice(0, -1)) dir = await dir.getDirectoryHandle(d, { create: true });
    const w = await (await dir.getFileHandle(parts[parts.length - 1], { create: true })).createWritable();
    await w.write(out.target.buffer);
    await w.close();
  }, [src, caminho, seg] as const);
}
