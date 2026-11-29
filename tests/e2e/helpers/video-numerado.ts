/**
 * Etapa 5 (T5.01 a T5.03): vídeo de teste com o número do quadro desenhado em 9 barras (1 bit por barra).
 * Branco = 1, preto = 0. A leitura do número de cada quadro prova a precisão de 1 quadro do corte.
 * O vídeo é criado no teste, com o Mediabunny dentro da página: o repositório não guarda vídeo.
 */
import fs from 'node:fs';
import path from 'node:path';
import { type Page } from '@playwright/test';

const MEDIABUNNY = path.resolve(import.meta.dirname, '..', '..', '..', 'node_modules', 'mediabunny', 'dist', 'bundles', 'mediabunny.min.mjs');
const BITS = 9;
export const NUM_W = 320, NUM_H = 180;

export interface VideoNumerado { seg: number; fps: number; keyFrameSec: number; width?: number; height?: number }

/** Cria o vídeo numerado no OPFS (caminho com `/`). Quadros-chave a cada `keyFrameSec` segundos. */
export async function criarVideoNumerado(page: Page, caminho: string, v: VideoNumerado): Promise<void> {
  const code = fs.readFileSync(MEDIABUNNY, 'utf8');
  await page.evaluate(async ([src, p, o, bits, w0, h0]) => {
    let w: number = w0, h: number = h0;
    const url = URL.createObjectURL(new Blob([src as string], { type: 'text/javascript' }));
    const M: any = await import(url);
    const opt = o as VideoNumerado;
    w = opt.width || w; h = opt.height || h;
    const cv = new OffscreenCanvas(w as number, h as number);
    const g = cv.getContext('2d')!;
    const out = new M.Output({ format: new M.Mp4OutputFormat({ fastStart: 'in-memory' }), target: new M.BufferTarget() });
    const source = new M.CanvasSource(cv, { codec: 'avc', bitrate: 2e6, keyFrameInterval: opt.keyFrameSec });
    out.addVideoTrack(source, { frameRate: opt.fps });
    await out.start();
    const n = Math.round(opt.seg * opt.fps);
    const bw = (w as number) / (bits as number);
    for (let k = 0; k < n; k++) {
      for (let b = 0; b < (bits as number); b++) {
        g.fillStyle = (k >> b) & 1 ? '#fff' : '#000';
        g.fillRect(b * bw, 0, bw, h as number);
      }
      await source.add(k / opt.fps, 1 / opt.fps);
    }
    await out.finalize();
    let dir: any = await navigator.storage.getDirectory();
    const parts = (p as string).split('/');
    for (const d of parts.slice(0, -1)) dir = await dir.getDirectoryHandle(d, { create: true });
    const wr = await (await dir.getFileHandle(parts[parts.length - 1], { create: true })).createWritable();
    await wr.write(out.target.buffer);
    await wr.close();
  }, [code, caminho, v, BITS, NUM_W, NUM_H] as const);
}

export interface QuadrosLidos { numeros: number[]; primeiroTempo: number }

/** Decodifica todos os quadros de um MP4 do OPFS e lê o número desenhado em cada um. */
export async function lerQuadrosNumerados(page: Page, caminho: string): Promise<QuadrosLidos> {
  const code = fs.readFileSync(MEDIABUNNY, 'utf8');
  return page.evaluate(async ([src, p, bits, w, h]) => {
    const url = URL.createObjectURL(new Blob([src as string], { type: 'text/javascript' }));
    const M: any = await import(url);
    let dir: any = await navigator.storage.getDirectory();
    const parts = (p as string).split('/');
    for (const d of parts.slice(0, -1)) dir = await dir.getDirectoryHandle(d);
    const file = await (await dir.getFileHandle(parts[parts.length - 1])).getFile();
    const input = new M.Input({ source: new M.BlobSource(file), formats: M.ALL_FORMATS });
    const track = await input.getPrimaryVideoTrack();
    const cv = new OffscreenCanvas(w as number, h as number);
    const g = cv.getContext('2d', { willReadFrequently: true })!;
    const bw = (w as number) / (bits as number);
    const numeros: number[] = [];
    let primeiroTempo = NaN;
    for await (const s of new M.VideoSampleSink(track).samples()) {
      if (Number.isNaN(primeiroTempo)) primeiroTempo = s.timestamp;
      s.draw(g, 0, 0, w as number, h as number);
      s.close();
      const row = g.getImageData(0, Math.floor((h as number) / 2), w as number, 1).data;
      let n = 0;
      for (let b = 0; b < (bits as number); b++) {
        const x = Math.floor(b * bw + bw / 2);
        if (row[x * 4] > 128) n |= 1 << b;
      }
      numeros.push(n);
    }
    input.dispose();
    return { numeros, primeiroTempo };
  }, [code, caminho, BITS, NUM_W, NUM_H] as const);
}
