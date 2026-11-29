// Etapa 3, tarefa 1: o desenho roda no Web Worker. `render/` não pode depender do DOM.
// - makeCanvas: <canvas> na thread principal; OffscreenCanvas no worker.
// - drawCover: mesmo recorte da v51 para vídeo, imagem e canvas; também aceita VideoFrame, ImageBitmap e OffscreenCanvas.
import { afterEach, describe, expect, it } from 'vitest';
import { loadV51 } from '../helpers/v51';
import { makeCanvas, mediaSize } from '../../src/render/canvas.js';
import { drawCover } from '../../src/render/background.js';

const v51 = loadV51<{ drawCover: (ctx: any, media: any, w: number, h: number) => void }>(['drawCover']);

class FakeOffscreen { constructor(public width: number, public height: number) {} }
class FakeBitmap { constructor(public width: number, public height: number) {} }

function recorder() {
  const calls: any[][] = [];
  return { calls, ctx: { drawImage: (...a: any[]) => calls.push(a.slice(1)) } };
}

afterEach(() => {
  delete (globalThis as any).document;
  delete (globalThis as any).OffscreenCanvas;
  delete (globalThis as any).ImageBitmap;
});

describe('makeCanvas', () => {
  it('na thread principal cria um <canvas> do documento', () => {
    const made: any[] = [];
    (globalThis as any).document = { createElement: (tag: string) => { const c = { tagName: tag.toUpperCase(), width: 0, height: 0 }; made.push(c); return c; } };
    (globalThis as any).OffscreenCanvas = FakeOffscreen;
    const c = makeCanvas(320, 200);
    expect(made).toHaveLength(1);
    expect(c).toMatchObject({ tagName: 'CANVAS', width: 320, height: 200 });
  });

  it('no worker (sem document) cria um OffscreenCanvas', () => {
    (globalThis as any).OffscreenCanvas = FakeOffscreen;
    const c = makeCanvas(64, 32);
    expect(c).toBeInstanceOf(FakeOffscreen);
    expect([c.width, c.height]).toEqual([64, 32]);
  });
});

describe('drawCover igual à v51', () => {
  const medias: Record<string, any> = {
    video: { videoWidth: 1280, videoHeight: 720, width: 0, height: 0 },
    imagem: { naturalWidth: 800, naturalHeight: 1200, width: 10, height: 10 },
    canvas: { tagName: 'CANVAS', width: 1920, height: 1200 },
    vazio: { videoWidth: 0, videoHeight: 0 },
  };
  for (const [name, media] of Object.entries(medias)) {
    it(name, () => {
      const a = recorder(), b = recorder();
      v51.drawCover(a.ctx, media, 1920, 1080);
      drawCover(b.ctx, media, 1920, 1080);
      expect(b.calls).toEqual(a.calls);
    });
  }

  it('aceita VideoFrame (displayWidth), ImageBitmap e OffscreenCanvas', () => {
    (globalThis as any).OffscreenCanvas = FakeOffscreen;
    (globalThis as any).ImageBitmap = FakeBitmap;
    const ref = recorder();
    v51.drawCover(ref.ctx, { videoWidth: 1280, videoHeight: 720 }, 1920, 1080);
    for (const m of [{ displayWidth: 1280, displayHeight: 720 }, new FakeBitmap(1280, 720), new FakeOffscreen(1280, 720)]) {
      const r = recorder();
      drawCover(r.ctx, m, 1920, 1080);
      expect(r.calls).toEqual(ref.calls);
    }
  });

  it('mediaSize devolve 0 para mídia sem tamanho', () => {
    expect(mediaSize({})).toEqual({ w: 0, h: 0 });
  });
});
